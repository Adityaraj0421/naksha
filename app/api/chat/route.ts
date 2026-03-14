import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { eq, asc, sql, and } from 'drizzle-orm'
import { db } from '@/lib/db'
import * as schema from '@/lib/db/schema'
import { conversation, message } from '@/lib/db/schema'
import { getWorkspaceByClerkOrgId } from '@/lib/workspace'
import { checkConversationLimit } from '@/lib/billing/limits'
import { embedText } from '@/lib/rag/embed'
import { retrieveChunks } from '@/lib/rag/retrieve'
import { routeToRole } from '@/lib/ai/router'
import { streamChat } from '@/lib/ai/stream'
import { ROLE_KEYS, type RoleKey } from '@/lib/ai/roles'

export async function POST(req: Request) {
  const { userId, orgId } = await auth()
  if (!userId || !orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const ws = await getWorkspaceByClerkOrgId(orgId)
  if (!ws) return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })

  const body: unknown = await req.json()
  const { conversationId, content, roleKey: explicitRole } =
    (body as { conversationId?: string; content?: string; roleKey?: string }) ?? {}

  if (!content || typeof content !== 'string') {
    return NextResponse.json({ error: 'content required' }, { status: 400 })
  }

  // Check conversation limit (free plan: 50/mo)
  const limit = await checkConversationLimit(ws)
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Conversation limit reached. Upgrade to Pro.' }, { status: 429 })
  }

  // Resolve or create conversation
  let convId = conversationId
  if (!convId) {
    const [conv] = await db
      .insert(conversation)
      .values({ workspaceId: ws.id, userId, roleKey: explicitRole ?? null })
      .returning()
    convId = conv.id
  }

  // Verify conversation belongs to this workspace (prevents IDOR)
  if (conversationId) {
    const existing = await db.select({ id: schema.conversation.id })
      .from(schema.conversation)
      .where(and(
        eq(schema.conversation.id, conversationId),
        eq(schema.conversation.workspaceId, ws.id)
      ))
      .limit(1)

    if (existing.length === 0) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
    }
  }

  // RAG: embed + retrieve (must happen before role resolution per pipeline spec)
  const queryEmbedding = await embedText(content)
  const chunks = await retrieveChunks({ workspaceId: ws.id, queryEmbedding })

  // Resolve role: validate explicitRole against ROLE_KEYS before trusting it
  const isValidRole = (r: unknown): r is RoleKey =>
    typeof r === 'string' && (ROLE_KEYS as readonly string[]).includes(r)
  const resolvedRole: RoleKey = (explicitRole && isValidRole(explicitRole))
    ? explicitRole
    : await routeToRole(content)

  // Fetch conversation history (last 10 turns) in chronological order
  // History goes into the messages array — NOT the system prompt (context-builder handles system prompt)
  const history = await db.query.message.findMany({
    where: eq(message.conversationId, convId),
    orderBy: [asc(message.createdAt)],
    limit: 10,
  })
  const historyMessages = history.map(m => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }))

  // Save user message
  await db.insert(message).values({
    conversationId: convId,
    role: 'user',
    content,
    metadata: { role_key: resolvedRole },
  })

  // Stream Anthropic response
  const stream = await streamChat({
    roleKey: resolvedRole,
    chunks,
    messages: [...historyMessages, { role: 'user', content }],
  })

  // Collect full response for storage, stream tokens to client
  let fullResponse = ''
  let inputTokens = 0
  let outputTokens = 0

  const readableStream = new ReadableStream({
    start(controller) {
      ;(async () => {
        try {
          // Increment quota only after a real stream has been obtained
          if (!conversationId) {
            await db.update(schema.workspace)
              .set({ conversationsThisMonth: sql`${schema.workspace.conversationsThisMonth} + 1` })
              .where(eq(schema.workspace.id, ws.id))
          }

          for await (const event of stream) {
            if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
              fullResponse += event.delta.text
              controller.enqueue(new TextEncoder().encode(event.delta.text))
            }
            if (event.type === 'message_delta' && event.usage) {
              outputTokens = event.usage.output_tokens
            }
            if (event.type === 'message_start' && event.message.usage) {
              inputTokens = event.message.usage.input_tokens
            }
          }

          // Save assistant message after stream completes
          // Fix 4: Rename tokensUsed → tokens_used and roleKey → role_key in metadata
          await db.insert(message).values({
            conversationId: convId,
            role: 'assistant',
            content: fullResponse,
            metadata: { role_key: resolvedRole, tokens_used: inputTokens + outputTokens },
          })
        } catch (err) {
          controller.error(err)
        } finally {
          controller.close()
        }
      })()
    },
  })

  return new Response(readableStream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Conversation-Id': convId,
      'X-Role-Key': resolvedRole,
    },
  })
}
