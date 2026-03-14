import { redirect } from 'next/navigation'
import { eq, asc } from 'drizzle-orm'
import { auth } from '@clerk/nextjs/server'
import { db } from '@/lib/db'
import * as schema from '@/lib/db/schema'
import { getWorkspaceByClerkOrgId } from '@/lib/workspace'
import ChatPageClient from './ChatPageClient'

interface PageProps {
  params: Promise<{ conversationId: string }>
}

export default async function ChatConversationPage({ params }: PageProps) {
  const { conversationId } = await params
  const { userId, orgId } = await auth()

  if (!userId || !orgId) redirect('/sign-in')

  const ws = await getWorkspaceByClerkOrgId(orgId)
  if (!ws) redirect('/onboarding')

  // Verify conversation belongs to this workspace
  const [conv] = await db
    .select()
    .from(schema.conversation)
    .where(eq(schema.conversation.id, conversationId))

  if (!conv || conv.workspaceId !== ws.id) redirect('/')

  const dbMessages = await db
    .select()
    .from(schema.message)
    .where(eq(schema.message.conversationId, conversationId))
    .orderBy(asc(schema.message.createdAt))

  const messages = dbMessages.map((m) => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
    roleKey: m.metadata?.roleKey,
  }))

  return (
    <ChatPageClient
      conversationId={conversationId}
      initialMessages={messages}
      workspaceId={ws.id}
    />
  )
}
