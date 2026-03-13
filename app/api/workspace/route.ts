import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createWorkspace, getWorkspaceByClerkOrgId } from '@/lib/workspace'

export async function POST(req: Request) {
  const { userId, orgId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { name } = await req.json()
  if (!name || typeof name !== 'string') {
    return NextResponse.json({ error: 'name required' }, { status: 400 })
  }

  if (!orgId) {
    return NextResponse.json({ error: 'No Clerk org — create an organisation first' }, { status: 400 })
  }

  // Idempotent — return existing workspace if org already has one
  const existing = await getWorkspaceByClerkOrgId(orgId)
  if (existing) return NextResponse.json(existing)

  const ws = await createWorkspace({ clerkOrgId: orgId, name, ownerUserId: userId })
  return NextResponse.json(ws, { status: 201 })
}
