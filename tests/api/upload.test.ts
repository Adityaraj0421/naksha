// @vitest-environment node
import { describe, it, expect, vi } from 'vitest'

vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn().mockResolvedValue({ userId: 'user-1', orgId: 'org-1' }),
}))

vi.mock('@/lib/workspace', () => ({
  getWorkspaceByClerkOrgId: vi.fn().mockResolvedValue({ id: 'ws-1' }),
}))

vi.mock('@vercel/blob', () => ({
  put: vi.fn().mockResolvedValue({ url: 'https://example.com/file.txt' }),
}))

vi.mock('@/lib/db', () => ({
  db: {
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([{ id: 'doc-1' }]),
  },
}))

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
})
