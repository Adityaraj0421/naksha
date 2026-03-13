import { describe, it, expect } from 'vitest'
import { buildSystemPrompt } from '@/lib/rag/context-builder'

describe('buildSystemPrompt', () => {
  it('includes the role system prompt', () => {
    const prompt = buildSystemPrompt({
      roleKey: 'ui-designer',
      chunks: [],
    })
    expect(prompt).toContain('UI Designer')
    expect(prompt).toContain('component design')
  })

  it('includes retrieved knowledge chunks in a context block', () => {
    const chunks = [
      { id: 'c1', content: 'Agency uses Inter Bold for headings', score: 0.9 },
      { id: 'c2', content: 'Primary brand colour is #E8633A', score: 0.85 },
    ]
    const prompt = buildSystemPrompt({ roleKey: 'ui-designer', chunks })
    expect(prompt).toContain('<context>')
    expect(prompt).toContain('Inter Bold')
    expect(prompt).toContain('#E8633A')
  })

  it('omits context block when no chunks', () => {
    const prompt = buildSystemPrompt({ roleKey: 'ui-designer', chunks: [] })
    expect(prompt).not.toContain('<context>')
  })
})
