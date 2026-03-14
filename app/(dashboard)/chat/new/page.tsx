import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import NewChatClient from './NewChatClient'

export default async function NewChatPage() {
  const { userId, orgId } = await auth()
  if (!userId || !orgId) redirect('/sign-in')
  return <NewChatClient />
}
