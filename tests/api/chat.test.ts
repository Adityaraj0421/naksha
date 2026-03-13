// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock auth
vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn().mockReturnValue({ userId: 'user_1', orgId: 'org_1' }),
}))

vi.mock('@/lib/workspace', () => ({
  getWorkspaceByClerkOrgId: vi.fn().mockResolvedValue({
    id: 'ws-1', plan: 'pro', conversationsThisMonth: 0,
  }),
}))

vi.mock('@/lib/billing/limits', () => ({
  checkConversationLimit: vi.fn().mockResolvedValue({ allowed: true }),
}))

vi.mock('@/lib/rag/embed', () => ({
  embedText: vi.fn().mockResolvedValue(new Array(1536).fill(0.1)),
}))

vi.mock('@/lib/rag/retrieve', () => ({
  retrieveChunks: vi.fn().mockResolvedValue([]),
}))

vi.mock('@/lib/ai/router', () => ({
  routeToRole: vi.fn().mockResolvedValue('ui-designer'),
}))

vi.mock('@/lib/db', () => ({
  db: {
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([{ id: 'conv-1' }]),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockResolvedValue(undefined),
    query: {
      message: {
        findMany: vi.fn().mockResolvedValue([]),
      },
    },
  },
}))

// Mock the Anthropic streaming response
vi.mock('@/lib/ai/stream', () => ({
  streamChat: vi.fn().mockResolvedValue({
    [Symbol.asyncIterator]: async function* () {
      yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Hello!' } }
      yield { type: 'message_delta', usage: { output_tokens: 5 } }
      yield { type: 'message_start', message: { usage: { input_tokens: 10 } } }
    },
  }),
}))

import { POST } from '@/app/api/chat/route'
import { checkConversationLimit } from '@/lib/billing/limits'
import { db } from '@/lib/db'

const mockCheckConversationLimit = vi.mocked(checkConversationLimit)
const mockDb = db as unknown as {
  insert: ReturnType<typeof vi.fn>
  values: ReturnType<typeof vi.fn>
  returning: ReturnType<typeof vi.fn>
  update: ReturnType<typeof vi.fn>
  set: ReturnType<typeof vi.fn>
  where: ReturnType<typeof vi.fn>
  query: { message: { findMany: ReturnType<typeof vi.fn> } }
}

describe('POST /api/chat', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Restore defaults after each test
    mockCheckConversationLimit.mockResolvedValue({ allowed: true })
    mockDb.insert.mockReturnThis()
    mockDb.values.mockReturnThis()
    mockDb.returning.mockResolvedValue([{ id: 'conv-1' }])
    mockDb.update.mockReturnThis()
    mockDb.set.mockReturnThis()
    mockDb.where.mockResolvedValue(undefined)
    mockDb.query.message.findMany.mockResolvedValue([])
  })

  it('returns 400 when content is missing', async () => {
    const req = new Request('http://localhost/api/chat', {
      method: 'POST',
      body: JSON.stringify({}),
      headers: { 'Content-Type': 'application/json' },
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('returns a streaming response with X-Conversation-Id header', async () => {
    const req = new Request('http://localhost/api/chat', {
      method: 'POST',
      body: JSON.stringify({ content: 'Help me design a button' }),
      headers: { 'Content-Type': 'application/json' },
    })
    const res = await POST(req)
    expect(res.status).toBe(200)
    expect(res.headers.get('X-Conversation-Id')).toBe('conv-1')
    expect(res.headers.get('X-Role-Key')).toBeTruthy()
  })

  it('returns 429 when conversation limit exceeded', async () => {
    mockCheckConversationLimit.mockResolvedValue({
      allowed: false,
      reason: 'Monthly conversation limit reached',
    })
    const req = new Request('http://localhost/api/chat', {
      method: 'POST',
      body: JSON.stringify({ content: 'Help me design a button' }),
      headers: { 'Content-Type': 'application/json' },
    })
    const res = await POST(req)
    expect(res.status).toBe(429)
  })

  it('increments conversations_this_month for new conversations', async () => {
    const req = new Request('http://localhost/api/chat', {
      method: 'POST',
      body: JSON.stringify({ content: 'Help me design a button' }),
      headers: { 'Content-Type': 'application/json' },
    })
    await POST(req)
    expect(mockDb.update).toHaveBeenCalled()
  })
})
