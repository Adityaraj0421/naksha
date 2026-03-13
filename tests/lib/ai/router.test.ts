import { describe, it, expect, vi } from 'vitest'

// We need to control the mock return per-test, so use a mutable ref pattern.
let mockResponseText = 'ui-designer'

vi.mock('@anthropic-ai/sdk', () => ({
  default: vi.fn().mockImplementation(function () {
    return {
      messages: {
        create: vi.fn().mockImplementation(async () => ({
          content: [{ type: 'text', text: mockResponseText }],
        })),
      },
    }
  }),
}))

import { routeToRole } from '@/lib/ai/router'

describe('routeToRole', () => {
  it('returns a valid role key when LLM responds with a known role', async () => {
    mockResponseText = 'ui-designer'
    const role = await routeToRole('Can you help me pick colours for a dashboard?')
    expect(['design-manager','ui-designer','ux-researcher','brand-strategist',
            'frontend-developer','accessibility-auditor','motion-designer',
            'copywriter','analytics-designer']).toContain(role)
  })

  it('falls back to design-manager when LLM returns an unrecognised role key', async () => {
    mockResponseText = 'unknown-role'
    const role = await routeToRole('Help me')
    expect(role).toBe('design-manager')
  })
})
