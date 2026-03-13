import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { getWorkspaceByClerkOrgId } from '@/lib/workspace'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { userId, orgId } = await auth()
  if (!userId) redirect('/sign-in')

  // If user has no org yet, redirect to workspace creation
  if (!orgId) redirect('/onboarding')

  const ws = await getWorkspaceByClerkOrgId(orgId)
  if (!ws) redirect('/onboarding')

  return (
    <div className="flex h-screen bg-[#FAFAF8]">
      {/* Sidebar + topbar added in Chunk 5 */}
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  )
}
