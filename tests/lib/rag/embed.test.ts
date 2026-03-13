import { describe, it, expect, vi } from 'vitest'

vi.mock('openai', () => {
  const mockCreate = vi.fn().mockResolvedValue({
    data: [
      { embedding: new Array(1536).fill(0.1) },
      { embedding: new Array(1536).fill(0.2) },
    ],
  })
  class MockOpenAI {
    embeddings = { create: mockCreate }
  }
  return { default: MockOpenAI }
})

import { embedText, embedBatch } from '@/lib/rag/embed'

describe('embedText', () => {
  it('returns a 1536-dimension vector', async () => {
    const result = await embedText('design system tokens')
    expect(result).toHaveLength(1536)
    expect(typeof result[0]).toBe('number')
  })
})

describe('embedBatch', () => {
  it('returns an array of vectors matching input length', async () => {
    const results = await embedBatch(['text one', 'text two'])
    expect(results).toHaveLength(2)
    expect(results[0]).toHaveLength(1536)
  })
})
