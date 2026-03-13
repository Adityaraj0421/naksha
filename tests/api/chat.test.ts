// @vitest-environment node
import { describe, it, expect, vi } from 'vitest'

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

describe('POST /api/chat', () => {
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
})
