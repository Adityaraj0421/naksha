import { describe, it, expect } from 'vitest'
import { chunkText } from '@/lib/rag/chunk'

describe('chunkText', () => {
  it('splits text into chunks of roughly maxChars', () => {
    const text = Array(20).fill('This is a sentence. ').join('')
    const chunks = chunkText(text, { maxChars: 100, overlap: 20 })
    expect(chunks.length).toBeGreaterThan(1)
    chunks.forEach(c => expect(c.length).toBeLessThanOrEqual(130)) // allows for overlap
  })

  it('does not split in the middle of a sentence when possible', () => {
    const text = 'First sentence. Second sentence. Third sentence.'
    const chunks = chunkText(text, { maxChars: 30, overlap: 0 })
    // Each chunk should end at a sentence boundary
    chunks.forEach(c => expect(c.trim()).toMatch(/[.!?]$/))
  })

  it('returns the full text as one chunk if under maxChars', () => {
    const text = 'Short text.'
    const chunks = chunkText(text, { maxChars: 500, overlap: 0 })
    expect(chunks).toHaveLength(1)
    expect(chunks[0]).toBe('Short text.')
  })
})
