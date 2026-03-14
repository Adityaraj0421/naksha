// Plan seat limits
export const PLAN_SEAT_LIMITS: Record<string, number> = {
  free: 2,
  pro: 5,
  agency: 20,
}

// Plan conversation limits (null = unlimited)
export const PLAN_CONVERSATION_LIMITS: Record<string, number | null> = {
  free: 50,
  pro: null,
  agency: null,
}

// --- Seat limit helpers ---

export function getSeatLimit(plan: string): number {
  return PLAN_SEAT_LIMITS[plan] ?? 2
}

export function checkSeatLimit(workspace: {
  plan: string
  seatCount: number
}): { allowed: boolean; reason?: string } {
  const limit = getSeatLimit(workspace.plan)
  if (workspace.seatCount < limit) {
    return { allowed: true }
  }
  const planLabel =
    workspace.plan.charAt(0).toUpperCase() + workspace.plan.slice(1)
  return {
    allowed: false,
    reason: `${planLabel} plan allows up to ${limit} seat${limit === 1 ? '' : 's'}`,
  }
}

// --- Conversation limit helpers ---

export function getConversationLimit(plan: string): number | null {
  if (Object.prototype.hasOwnProperty.call(PLAN_CONVERSATION_LIMITS, plan)) {
    return PLAN_CONVERSATION_LIMITS[plan]
  }
  return 50 // safe default for unknown plans
}

interface Workspace {
  plan: string
  conversationsThisMonth: number
}

export function checkConversationLimit(
  ws: Workspace
): { allowed: boolean; limit: number | null; used: number; remaining?: number; reason?: string } {
  const limit = getConversationLimit(ws.plan)
  const used = ws.conversationsThisMonth

  if (limit === null) {
    // unlimited plan
    return { allowed: true, limit: null, used }
  }

  const remaining = limit - used
  if (used >= limit) {
    const planLabel = ws.plan.charAt(0).toUpperCase() + ws.plan.slice(1)
    return {
      allowed: false,
      limit,
      used,
      remaining: 0,
      reason: `${planLabel} plan allows up to ${limit} conversations per month`,
    }
  }
  return {
    allowed: true,
    limit,
    used,
    remaining: Math.max(0, remaining),
  }
}
