import { db } from '@/lib/db'
import { workspace, workspaceMember } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export async function createWorkspace({
  clerkOrgId,
  name,
  ownerUserId,
}: {
  clerkOrgId: string
  name: string
  ownerUserId: string
}) {
  const slug = slugify(name)
  if (!slug) throw new Error(`Could not generate a valid slug from name: "${name}"`)

  const [ws] = await db
    .insert(workspace)
    .values({ clerkOrgId, name, slug, seatCount: 1 })
    .returning()

  await db.insert(workspaceMember).values({
    workspaceId: ws.id,
    userId: ownerUserId,
    role: 'owner',
    joinedAt: new Date(),
  })

  return ws
}

export async function getWorkspaceByClerkOrgId(clerkOrgId: string) {
  return db.query.workspace.findFirst({
    where: eq(workspace.clerkOrgId, clerkOrgId),
  })
}
