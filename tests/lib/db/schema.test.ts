import { describe, it, expect } from 'vitest'
import { workspace, workspaceMember, knowledgeDocument, knowledgeChunk, conversation, message, task } from '@/lib/db/schema'

describe('database schema', () => {
  it('exports all required tables', () => {
    expect(workspace).toBeDefined()
    expect(workspaceMember).toBeDefined()
    expect(knowledgeDocument).toBeDefined()
    expect(knowledgeChunk).toBeDefined()
    expect(conversation).toBeDefined()
    expect(message).toBeDefined()
    expect(task).toBeDefined()
  })

  it('workspace table has required columns', () => {
    const cols = Object.keys(workspace)
    expect(cols).toContain('id')
    expect(cols).toContain('slug')
    expect(cols).toContain('plan')
    expect(cols).toContain('clerkOrgId')
    expect(cols).toContain('conversationsThisMonth')
  })
})
