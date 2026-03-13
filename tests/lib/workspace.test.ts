import { describe, it, expect, vi } from 'vitest'

// Mock Drizzle db
vi.mock('@/lib/db', () => ({
  db: {
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([{
      id: 'ws-1',
      slug: 'acme-studio',
      name: 'Acme Studio',
      plan: 'free',
      clerkOrgId: 'org_123',
      seatCount: 1,
      conversationsThisMonth: 0,
      createdAt: new Date(),
    }]),
    query: {
      workspace: {
        findFirst: vi.fn(),
      }
    }
  }
}))

import { createWorkspace, getWorkspaceByClerkOrgId } from '@/lib/workspace'

describe('workspace helpers', () => {
  it('createWorkspace inserts and returns workspace', async () => {
    const result = await createWorkspace({
      clerkOrgId: 'org_123',
      name: 'Acme Studio',
      ownerUserId: 'user_abc',
    })
    expect(result.clerkOrgId).toBe('org_123')
    expect(result.plan).toBe('free')
  })
})
