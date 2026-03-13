import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/db', () => ({
  db: {
    execute: vi.fn().mockResolvedValue([
      { id: 'c1', content: 'Brand uses Inter font', score: 0.92 },
    ]),
  },
}))

import { retrieveChunks } from '@/lib/rag/retrieve'

describe('retrieveChunks', () => {
  it('returns chunks with similarity score', async () => {
    const results = await retrieveChunks({
      workspaceId: 'ws-1',
      queryEmbedding: new Array(1536).fill(0.1),
      topK: 5,
    })
    expect(results.length).toBeGreaterThan(0)
    expect(results[0]).toHaveProperty('content')
    expect(results[0]).toHaveProperty('score')
  })

  it('filters below threshold', async () => {
    // mock returns score 0.92 which is above default threshold 0.75
    const results = await retrieveChunks({
      workspaceId: 'ws-1',
      queryEmbedding: new Array(1536).fill(0.1),
      topK: 5,
      threshold: 0.95,
    })
    // 0.92 < 0.95 → filtered out
    expect(results).toHaveLength(0)
  })
})
