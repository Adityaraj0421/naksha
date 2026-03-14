import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-02-25.clover',
})

// Map Stripe price IDs to plan names
// These are set via env vars so they work for test + prod
export function getPlanFromPriceId(priceId: string): 'pro' | 'agency' | null {
  if (priceId === process.env.STRIPE_PRO_PRICE_ID) return 'pro'
  if (priceId === process.env.STRIPE_AGENCY_PRICE_ID) return 'agency'
  return null
}
