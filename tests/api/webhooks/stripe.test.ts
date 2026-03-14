// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

// vi.mock is hoisted to the top of the file by vitest, so factories cannot
// reference variables declared with const/let below. Use inline vi.fn() and
// retrieve them via vi.mocked() after the import.

vi.mock('@/lib/billing/stripe', () => ({
  stripe: {
    webhooks: {
      constructEvent: vi.fn(),
    },
  },
  getPlanFromPriceId: vi.fn(),
}))

// Mock drizzle-orm eq
vi.mock('drizzle-orm', () => ({
  eq: vi.fn((col, val) => ({ col, val })),
}))

// Chainable db mock — functions must be declared inline
vi.mock('@/lib/db', () => {
  const mockWhere = vi.fn().mockResolvedValue(undefined)
  const mockSet = vi.fn().mockReturnValue({ where: mockWhere })
  const mockUpdate = vi.fn().mockReturnValue({ set: mockSet })
  return {
    db: {
      update: mockUpdate,
    },
  }
})

vi.mock('@/lib/db/schema', () => ({
  workspace: {},
}))

// ---- imports after mocks ----
import { POST } from '@/app/api/webhooks/stripe/route'
import { stripe, getPlanFromPriceId } from '@/lib/billing/stripe'
import { db } from '@/lib/db'

// Typed helpers
const mockConstructEvent = vi.mocked(stripe.webhooks.constructEvent)
const mockGetPlanFromPriceId = vi.mocked(getPlanFromPriceId)

// Typed db chain helpers — pull the functions off the live mock
const mockUpdate = vi.mocked(db.update) as ReturnType<typeof vi.fn>

function getMockSet(): ReturnType<typeof vi.fn> {
  return (mockUpdate.mock.results[0]?.value as { set: ReturnType<typeof vi.fn> })?.set
}
function getMockWhere(): ReturnType<typeof vi.fn> {
  return getMockSet()?.mock.results[0]?.value?.where
}

// Helper: build a NextRequest-like object
function makeRequest(body: string, sig?: string): Request {
  const headers: Record<string, string> = { 'content-type': 'text/plain' }
  if (sig !== undefined) headers['stripe-signature'] = sig

  return new Request('http://localhost/api/webhooks/stripe', {
    method: 'POST',
    body,
    headers,
  })
}

// Helper: build a minimal Stripe event
function makeEvent(type: string, data: object) {
  return {
    id: `evt_test`,
    object: 'event',
    type,
    data: { object: data },
    api_version: '2026-02-25.clover',
    created: Date.now(),
    livemode: false,
    pending_webhooks: 0,
    request: null,
  }
}

describe('POST /api/webhooks/stripe', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    // Re-wire the chain after clearAllMocks resets return values
    const mockWhere = vi.fn().mockResolvedValue(undefined)
    const mockSet = vi.fn().mockReturnValue({ where: mockWhere })
    mockUpdate.mockReturnValue({ set: mockSet })
    mockGetPlanFromPriceId.mockReturnValue(null)
  })

  // 1. Missing stripe-signature header
  it('returns 400 if stripe-signature header is missing', async () => {
    const req = makeRequest('{}') // no sig header
    const res = await POST(req)
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toMatch(/stripe-signature/i)
  })

  // 2. Invalid signature (constructEvent throws)
  it('returns 400 if constructEvent throws (invalid signature)', async () => {
    mockConstructEvent.mockImplementation(() => {
      throw new Error('No signatures found matching the expected signature for payload')
    })
    const req = makeRequest('{}', 'invalid-sig')
    const res = await POST(req)
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toContain('No signatures found')
  })

  // 3. customer.subscription.updated with known priceId → updates workspace plan
  it('customer.subscription.updated with known priceId updates workspace plan', async () => {
    mockGetPlanFromPriceId.mockReturnValue('pro')
    mockConstructEvent.mockReturnValue(
      makeEvent('customer.subscription.updated', {
        id: 'sub_1',
        customer: 'cus_abc',
        items: { data: [{ price: { id: 'price_pro_monthly' } }] },
      })
    )

    const req = makeRequest('{}', 'valid-sig')
    const res = await POST(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toEqual({ received: true })

    expect(mockUpdate).toHaveBeenCalled()
    expect(getMockSet()).toHaveBeenCalledWith({ plan: 'pro' })
    expect(getMockWhere()).toHaveBeenCalled()
  })

  // 4. customer.subscription.created with known priceId → updates workspace plan
  it('customer.subscription.created with known priceId updates workspace plan', async () => {
    mockGetPlanFromPriceId.mockReturnValue('pro')
    mockConstructEvent.mockReturnValue(
      makeEvent('customer.subscription.created', {
        id: 'sub_1',
        customer: 'cus_abc',
        items: { data: [{ price: { id: 'price_pro_monthly' } }] },
      })
    )

    const req = makeRequest('{}', 'valid-sig')
    const res = await POST(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toEqual({ received: true })

    expect(mockUpdate).toHaveBeenCalled()
    expect(getMockSet()).toHaveBeenCalledWith({ plan: 'pro' })
    expect(getMockWhere()).toHaveBeenCalled()
  })

  // 6. customer.subscription.deleted → downgrades workspace to 'free'
  it('customer.subscription.deleted downgrades workspace to free', async () => {
    mockConstructEvent.mockReturnValue(
      makeEvent('customer.subscription.deleted', {
        id: 'sub_1',
        customer: 'cus_abc',
        items: { data: [{ price: { id: 'price_pro_monthly' } }] },
      })
    )

    const req = makeRequest('{}', 'valid-sig')
    const res = await POST(req)
    expect(res.status).toBe(200)

    expect(mockUpdate).toHaveBeenCalled()
    expect(getMockSet()).toHaveBeenCalledWith({ plan: 'free' })
    expect(getMockWhere()).toHaveBeenCalled()
  })

  // 7. invoice.payment_succeeded with billing_reason: 'subscription_cycle' → resets conversations_this_month
  it('invoice.payment_succeeded with subscription_cycle resets conversations_this_month', async () => {
    mockConstructEvent.mockReturnValue(
      makeEvent('invoice.payment_succeeded', {
        id: 'in_1',
        customer: 'cus_abc',
        billing_reason: 'subscription_cycle',
      })
    )

    const req = makeRequest('{}', 'valid-sig')
    const res = await POST(req)
    expect(res.status).toBe(200)

    expect(mockUpdate).toHaveBeenCalled()
    expect(getMockSet()).toHaveBeenCalledWith({ conversationsThisMonth: 0 })
    expect(getMockWhere()).toHaveBeenCalled()
  })

  // 8. invoice.payment_succeeded with billing_reason: 'subscription_create' → does NOT reset counter
  it('invoice.payment_succeeded with subscription_create does NOT reset counter', async () => {
    mockConstructEvent.mockReturnValue(
      makeEvent('invoice.payment_succeeded', {
        id: 'in_2',
        customer: 'cus_abc',
        billing_reason: 'subscription_create',
      })
    )

    const req = makeRequest('{}', 'valid-sig')
    const res = await POST(req)
    expect(res.status).toBe(200)

    // db.update must NOT have been called
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  // 9. Unknown event type → returns { received: true } with 200
  it('unknown event type returns received: true with 200', async () => {
    mockConstructEvent.mockReturnValue(
      makeEvent('payment_intent.created', {
        id: 'pi_1',
        customer: 'cus_abc',
      })
    )

    const req = makeRequest('{}', 'valid-sig')
    const res = await POST(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toEqual({ received: true })

    // No DB calls for unrecognised events
    expect(mockUpdate).not.toHaveBeenCalled()
  })
})
