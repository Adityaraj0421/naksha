// @vitest-environment node
import { describe, it, expect, vi } from 'vitest'

vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn().mockResolvedValue({ userId: 'user-1', orgId: 'org-1' }),
}))

vi.mock('@/lib/workspace', () => ({
  getWorkspaceByClerkOrgId: vi.fn().mockResolvedValue({ id: 'ws-1' }),
}))

vi.mock('@vercel/blob', () => ({
  put: vi.fn().mockResolvedValue({ url: 'https://example.com/doc.md' }),
}))

vi.mock('@/lib/db', () => ({
  db: {
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([{
      id: 'doc-1',
      workspaceId: 'ws-1',
      title: 'brand.md',
      sourceType: 'upload',
      fileUrl: 'https://example.com/doc.md',
      status: 'processing',
    }]),
  },
}))

// Mock the ingest trigger fetch so it doesn't make real network calls
global.fetch = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }))

import { POST } from '@/app/api/knowledge/upload/route'

describe('POST /api/knowledge/upload', () => {
  it('returns 415 for unsupported file type', async () => {
    const formData = new FormData()
    formData.append('file', new File(['pdf bytes'], 'doc.pdf', { type: 'application/pdf' }))
    const req = new Request('http://localhost/api/knowledge/upload', {
      method: 'POST',
      body: formData,
    })
    const res = await POST(req)
    expect(res.status).toBe(415)
  })

  it('returns 201 and creates document record for .md file', async () => {
    const formData = new FormData()
    formData.append('file', new File(['# Brand Guide\n\nUse Inter font.'], 'brand.md', { type: 'text/markdown' }))
    const req = new Request('http://localhost/api/knowledge/upload', {
      method: 'POST',
      body: formData,
    })
    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(201)
    expect(body.id).toBe('doc-1')
    expect(body.status).toBe('processing')
  })
})
