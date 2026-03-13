// Conversation limit constants per plan
const LIMITS = {
  free: 50,
  pro: Infinity,
  agency: Infinity,
} as const

interface Workspace {
  plan: 'free' | 'pro' | 'agency'
  conversationsThisMonth: number
}

export async function checkConversationLimit(
  ws: Workspace
): Promise<{ allowed: boolean; limit: number; used: number }> {
  const limit = LIMITS[ws.plan]
  const used = ws.conversationsThisMonth
  return {
    allowed: used < limit,
    limit: limit === Infinity ? -1 : limit,
    used,
  }
}
