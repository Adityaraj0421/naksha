import { describe, it, expect } from 'vitest'
import {
  getSeatLimit,
  checkSeatLimit,
  getConversationLimit,
  checkConversationLimit,
  PLAN_SEAT_LIMITS,
  PLAN_CONVERSATION_LIMITS,
} from '@/lib/billing/limits'

describe('getSeatLimit', () => {
  it('returns 2 for free plan', () => {
    expect(getSeatLimit('free')).toBe(2)
  })

  it('returns 5 for pro plan', () => {
    expect(getSeatLimit('pro')).toBe(5)
  })

  it('returns 20 for agency plan', () => {
    expect(getSeatLimit('agency')).toBe(20)
  })

  it('returns 2 for unknown plan (safe default)', () => {
    expect(getSeatLimit('enterprise')).toBe(2)
    expect(getSeatLimit('')).toBe(2)
    expect(getSeatLimit('unknown')).toBe(2)
  })
})

describe('checkSeatLimit', () => {
  it('allows when seat count is below limit', () => {
    const result = checkSeatLimit({ plan: 'pro', seatCount: 3 })
    expect(result.allowed).toBe(true)
    expect(result.reason).toBeUndefined()
  })

  it('denies when seat count equals limit', () => {
    const result = checkSeatLimit({ plan: 'pro', seatCount: 5 })
    expect(result.allowed).toBe(false)
    expect(result.reason).toBeDefined()
  })

  it('denies when seat count exceeds limit', () => {
    const result = checkSeatLimit({ plan: 'free', seatCount: 10 })
    expect(result.allowed).toBe(false)
    expect(result.reason).toBeDefined()
  })

  it('includes plan name in denial reason', () => {
    const result = checkSeatLimit({ plan: 'pro', seatCount: 5 })
    expect(result.reason).toContain('Pro')
    expect(result.reason).toContain('5')
  })

  it('handles free plan (2 seats)', () => {
    const allowed = checkSeatLimit({ plan: 'free', seatCount: 1 })
    expect(allowed.allowed).toBe(true)

    const denied = checkSeatLimit({ plan: 'free', seatCount: 2 })
    expect(denied.allowed).toBe(false)
    expect(denied.reason).toContain('Free')
    expect(denied.reason).toContain('2')
  })

  it('handles agency plan (20 seats)', () => {
    const allowed = checkSeatLimit({ plan: 'agency', seatCount: 19 })
    expect(allowed.allowed).toBe(true)

    const denied = checkSeatLimit({ plan: 'agency', seatCount: 20 })
    expect(denied.allowed).toBe(false)
    expect(denied.reason).toContain('Agency')
    expect(denied.reason).toContain('20')
  })
})

describe('getConversationLimit', () => {
  it('returns 50 for free plan', () => {
    expect(getConversationLimit('free')).toBe(50)
  })

  it('returns null for pro plan (unlimited)', () => {
    expect(getConversationLimit('pro')).toBeNull()
  })

  it('returns null for agency plan (unlimited)', () => {
    expect(getConversationLimit('agency')).toBeNull()
  })

  it('returns 50 for unknown plan (safe default)', () => {
    expect(getConversationLimit('enterprise')).toBe(50)
    expect(getConversationLimit('')).toBe(50)
    expect(getConversationLimit('unknown')).toBe(50)
  })
})

describe('checkConversationLimit', () => {
  it('allows on pro and agency plans regardless of count', () => {
    const pro = checkConversationLimit({ plan: 'pro', conversationsThisMonth: 9999 })
    expect(pro.allowed).toBe(true)
    expect(pro.limit).toBeNull()

    const agency = checkConversationLimit({ plan: 'agency', conversationsThisMonth: 9999 })
    expect(agency.allowed).toBe(true)
    expect(agency.limit).toBeNull()
  })

  it('allows when count is below 50 on free plan', () => {
    const result = checkConversationLimit({ plan: 'free', conversationsThisMonth: 30 })
    expect(result.allowed).toBe(true)
  })

  it('denies when count equals 50 on free plan', () => {
    const result = checkConversationLimit({ plan: 'free', conversationsThisMonth: 50 })
    expect(result.allowed).toBe(false)
  })

  it('denies when count exceeds 50 on free plan', () => {
    const result = checkConversationLimit({ plan: 'free', conversationsThisMonth: 75 })
    expect(result.allowed).toBe(false)
  })

  it('includes remaining count in allowed response', () => {
    const result = checkConversationLimit({ plan: 'free', conversationsThisMonth: 30 })
    expect(result.allowed).toBe(true)
    expect(result.remaining).toBe(20)
    expect(result.used).toBe(30)
    expect(result.limit).toBe(50)
  })

  it('allows when count is one below limit on free plan', () => {
    const result = checkConversationLimit({ plan: 'free', conversationsThisMonth: 49 })
    expect(result.allowed).toBe(true)
    expect(result.remaining).toBe(1)
  })
})

describe('PLAN constants', () => {
  it('PLAN_SEAT_LIMITS has correct values for all plans', () => {
    expect(PLAN_SEAT_LIMITS.free).toBe(2)
    expect(PLAN_SEAT_LIMITS.pro).toBe(5)
    expect(PLAN_SEAT_LIMITS.agency).toBe(20)
  })

  it('PLAN_CONVERSATION_LIMITS has correct values', () => {
    expect(PLAN_CONVERSATION_LIMITS.free).toBe(50)
    expect(PLAN_CONVERSATION_LIMITS.pro).toBeNull()
    expect(PLAN_CONVERSATION_LIMITS.agency).toBeNull()
  })
})
