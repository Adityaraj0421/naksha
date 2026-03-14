import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { stripe, getPlanFromPriceId } from '@/lib/billing/stripe'
import { db } from '@/lib/db'
import { workspace } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

export async function POST(req: NextRequest) {
  const rawBody = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Webhook verification failed'
    return NextResponse.json({ error: message }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription
        const customerId = subscription.customer as string
        const priceId = subscription.items.data[0]?.price.id

        if (!priceId) {
          console.warn('[stripe-webhook] No price ID found in subscription', subscription.id)
          break
        }

        const plan = getPlanFromPriceId(priceId)

        if (plan === null) {
          console.warn('[stripe-webhook] Unknown price ID:', priceId)
          break
        }

        await db
          .update(workspace)
          .set({ plan })
          .where(eq(workspace.stripeCustomerId, customerId))

        break
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription
        const customerId = subscription.customer as string

        await db
          .update(workspace)
          .set({ plan: 'free' })
          .where(eq(workspace.stripeCustomerId, customerId))

        break
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice
        const customerId = invoice.customer as string

        // Only reset on subscription renewal, not the initial subscription invoice
        if (invoice.billing_reason === 'subscription_cycle') {
          await db
            .update(workspace)
            .set({ conversationsThisMonth: 0 })
            .where(eq(workspace.stripeCustomerId, customerId))
        }

        break
      }

      default:
        // Unknown event type — ignore
        break
    }
  } catch (err) {
    console.error('[stripe-webhook] handler error:', err)
    return NextResponse.json({ error: 'Handler failed' }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
