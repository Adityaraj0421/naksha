// @vitest-environment node
import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/db', () => ({
  db: {
    query: {
      knowledgeDocument: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'doc-1',
          workspaceId: 'ws-1',
          fileUrl: 'https://example.com/test.txt',
        }),
      },
    },
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockResolvedValue(undefined),
  },
}))

vi.mock('@/lib/rag/chunk', () => ({
  chunkText: vi.fn().mockReturnValue(['chunk one', 'chunk two']),
}))

vi.mock('@/lib/rag/embed', () => ({
  embedBatch: vi.fn().mockResolvedValue([
    new Array(1536).fill(0.1),
    new Array(1536).fill(0.2),
  ]),
}))

// Mock global fetch for the file content
global.fetch = vi.fn().mockResolvedValue({
  text: vi.fn().mockResolvedValue('Some brand guide content here.'),
} as any)

import { POST } from '@/app/api/knowledge/ingest/route'

describe('POST /api/knowledge/ingest', () => {
  it('returns 400 when documentId is missing', async () => {
    const req = new Request('http://localhost/api/knowledge/ingest', {
      method: 'POST',
      body: JSON.stringify({}),
      headers: { 'Content-Type': 'application/json' },
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('chunks, embeds, and stores a document', async () => {
    const { chunkText } = await import('@/lib/rag/chunk')
    const { embedBatch } = await import('@/lib/rag/embed')

    const req = new Request('http://localhost/api/knowledge/ingest', {
      method: 'POST',
      body: JSON.stringify({ documentId: 'doc-1' }),
      headers: { 'Content-Type': 'application/json' },
    })
    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.chunks).toBe(2)
    expect(chunkText).toHaveBeenCalledWith(
      'Some brand guide content here.',
      { maxChars: 800, overlap: 100 }
    )
    expect(embedBatch).toHaveBeenCalled()
  })
})
