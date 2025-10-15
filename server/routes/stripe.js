import { Router } from 'express'
import { getStripeInstance, constructWebhookEvent } from '../services/stripeService.js'
import { getUserByEmail, createUser, updateUserSubscription } from '../services/userService.js'
import { logAuditEvent, AuditEvent, extractRequestMetadata } from '../utils/auditLog.js'

export function createStripeRouter(config) {
  const router = Router()

  if (!config.stripe.enabled) {
    console.warn('[Stripe] Stripe is not configured. Webhook endpoint will return 501.')
    router.post('/', (req, res) => {
      res.status(501).json({ error: 'Stripe not configured' })
    })
    return router
  }

  const stripe = getStripeInstance(config.stripe.secretKey)

  /**
   * Stripe Webhook Handler
   * Handles all Stripe events (subscription updates, payments, cancellations, etc.)
   */
  router.post('/', async (req, res) => {
    const signature = req.headers['stripe-signature']

    if (!signature) {
      return res.status(400).json({ error: 'Missing stripe-signature header' })
    }

    let event
    try {
      // Construct event from raw body
      event = constructWebhookEvent(
        stripe,
        req.body,
        signature,
        config.stripe.webhookSecret
      )
    } catch (err) {
      console.error('[Stripe] Webhook signature verification failed:', err.message)
      return res.status(400).json({ error: 'Invalid signature' })
    }

    console.log(`[Stripe] Webhook event received: ${event.type}`)

    try {
      switch (event.type) {
        case 'checkout.session.completed':
          console.log('[Stripe] Processing checkout.session.completed event')
          await handleCheckoutCompleted(event.data.object)
          break

        case 'customer.subscription.created':
        case 'customer.subscription.updated':
          await handleSubscriptionUpdated(event.data.object)
          break

        case 'customer.subscription.deleted':
          await handleSubscriptionDeleted(event.data.object)
          break

        case 'invoice.payment_succeeded':
          await handlePaymentSucceeded(event.data.object)
          break

        case 'invoice.payment_failed':
          await handlePaymentFailed(event.data.object)
          break

        default:
          console.log(`[Stripe] Unhandled event type: ${event.type}`)
      }

      res.json({ received: true })
    } catch (err) {
      console.error(`[Stripe] Error handling webhook event ${event.type}:`, err)
      res.status(500).json({ error: 'Webhook handler failed' })
    }
  })

  return router
}

/**
 * Handle checkout.session.completed
 * This is called when a user successfully completes checkout
 * Creates the user account if it doesn't exist
 */
async function handleCheckoutCompleted(session) {
  console.log('[Stripe] handleCheckoutCompleted called with session:', {
    id: session.id,
    customer_email: session.customer_email,
    subscription: session.subscription,
    customer: session.customer,
    metadata: session.metadata
  })

  const { customer_email: email, subscription: subscriptionId, metadata, customer } = session

  if (!email || !subscriptionId) {
    console.warn('[Stripe] Checkout completed but missing email or subscription:', session.id)
    return
  }

  const uid = email.toLowerCase()
  let user = await getUserByEmail(uid)

  const now = Date.now()

  // If user doesn't exist, create it from metadata
  if (!user) {
    if (!metadata?.passwordHash || !metadata?.planId) {
      console.error('[Stripe] Cannot create user - missing metadata:', session.id)
      return
    }

    const { priceFor } = await import('../services/planService.js')

    const priceData = priceFor(metadata.planId, metadata.billing || 'monthly')

    await createUser({
      email: uid,
      passwordHash: metadata.passwordHash,
      profile: { name: metadata.name || uid.split('@')[0] },
      subscription: {
        planId: metadata.planId,
        billing: metadata.billing || 'monthly',
        amount: priceData.amount,
        currency: priceData.currency,
        startedAt: now,
        stripeSubscriptionId: subscriptionId,
        stripeCustomerId: customer,
        status: 'active'
      },
      verification: {
        tokenHash: null,
        requestedAt: null,
        expiresAt: null,
        verifiedAt: now // Auto-verified after payment
      },
      passwordReset: null
    })
    console.log(`[Stripe] Created new user account for ${email} (auto-verified after payment)`)
  } else {
    // User exists, update with Stripe subscription
    const updatedSubscription = {
      ...(user.subscription || {}),
      stripeSubscriptionId: subscriptionId,
      stripeCustomerId: customer,
      status: 'active'
    }

    if (metadata) {
      if (metadata.planId) updatedSubscription.planId = metadata.planId
      if (metadata.billing) updatedSubscription.billing = metadata.billing
    }

    await updateUserSubscription(uid, updatedSubscription)
  }

  // Re-fetch user for audit log
  user = await getUserByEmail(uid)

  await logAuditEvent(AuditEvent.SUBSCRIPTION_CHANGED, {
    email,
    details: {
      event: 'checkout_completed',
      subscriptionId,
      planId: user.subscription.planId
    }
  })

  console.log(`[Stripe] Checkout completed for ${email}, subscription: ${subscriptionId}`)
}

/**
 * Handle customer.subscription.updated
 * This is called when subscription changes (upgrade/downgrade, renewal, etc.)
 */
async function handleSubscriptionUpdated(subscription) {
  const { customer, id: subscriptionId, status, cancel_at_period_end, metadata } = subscription

  // Get customer email from Stripe
  const stripe = getStripeInstance(process.env.STRIPE_SECRET_KEY)
  const customerData = await stripe.customers.retrieve(customer)
  const email = customerData.email

  if (!email) {
    console.warn('[Stripe] Subscription updated but no customer email:', subscriptionId)
    return
  }

  const uid = email.toLowerCase()
  const user = await getUserByEmail(uid)

  if (!user) {
    console.warn(`[Stripe] Subscription updated for non-existent user: ${email}`)
    return
  }

  // Update subscription status
  const updatedSubscription = {
    ...(user.subscription || {}),
    stripeSubscriptionId: subscriptionId,
    status,
    cancelAtPeriodEnd: cancel_at_period_end
  }

  if (cancel_at_period_end) {
    updatedSubscription.cancelAt = subscription.cancel_at ? subscription.cancel_at * 1000 : null
  } else {
    delete updatedSubscription.cancelAt
  }

  if (metadata?.planId) {
    updatedSubscription.planId = metadata.planId
  }
  if (metadata?.billing) {
    updatedSubscription.billing = metadata.billing
  }

  await updateUserSubscription(uid, updatedSubscription)

  await logAuditEvent(AuditEvent.SUBSCRIPTION_CHANGED, {
    email,
    details: {
      event: 'subscription_updated',
      subscriptionId,
      status,
      cancelAtPeriodEnd: cancel_at_period_end
    }
  })

  console.log(`[Stripe] Subscription updated for ${email}: ${status}`)
}

/**
 * Handle customer.subscription.deleted
 * This is called when subscription is cancelled/deleted
 */
async function handleSubscriptionDeleted(subscription) {
  const { customer, id: subscriptionId } = subscription

  const stripe = getStripeInstance(process.env.STRIPE_SECRET_KEY)
  const customerData = await stripe.customers.retrieve(customer)
  const email = customerData.email

  if (!email) {
    console.warn('[Stripe] Subscription deleted but no customer email:', subscriptionId)
    return
  }

  const uid = email.toLowerCase()
  const user = await getUserByEmail(uid)

  if (!user) {
    console.warn(`[Stripe] Subscription deleted for non-existent user: ${email}`)
    return
  }

  // Mark subscription as cancelled
  if (user.subscription) {
    await updateUserSubscription(uid, {
      ...user.subscription,
      status: 'cancelled',
      cancelAt: Date.now()
    })
  }

  await logAuditEvent(AuditEvent.SUBSCRIPTION_CHANGED, {
    email,
    details: {
      event: 'subscription_deleted',
      subscriptionId
    }
  })

  console.log(`[Stripe] Subscription deleted for ${email}`)
}

/**
 * Handle invoice.payment_succeeded
 * This is called when a payment succeeds
 */
async function handlePaymentSucceeded(invoice) {
  const { customer, subscription: subscriptionId, amount_paid } = invoice

  const stripe = getStripeInstance(process.env.STRIPE_SECRET_KEY)
  const customerData = await stripe.customers.retrieve(customer)
  const email = customerData.email

  if (!email) {
    console.warn('[Stripe] Payment succeeded but no customer email')
    return
  }

  await logAuditEvent(AuditEvent.SUBSCRIPTION_CHANGED, {
    email,
    details: {
      event: 'payment_succeeded',
      subscriptionId,
      amountPaid: amount_paid / 100
    }
  })

  console.log(`[Stripe] Payment succeeded for ${email}: €${(amount_paid / 100).toFixed(2)}`)
}

/**
 * Handle invoice.payment_failed
 * This is called when a payment fails
 */
async function handlePaymentFailed(invoice) {
  const { customer, subscription: subscriptionId, amount_due } = invoice

  const stripe = getStripeInstance(process.env.STRIPE_SECRET_KEY)
  const customerData = await stripe.customers.retrieve(customer)
  const email = customerData.email

  if (!email) {
    console.warn('[Stripe] Payment failed but no customer email')
    return
  }

  const uid = email.toLowerCase()
  const user = await getUserByEmail(uid)

  if (user && user.subscription) {
    await updateUserSubscription(uid, {
      ...user.subscription,
      status: 'past_due'
    })
  }

  await logAuditEvent(AuditEvent.SUBSCRIPTION_CHANGED, {
    email,
    details: {
      event: 'payment_failed',
      subscriptionId,
      amountDue: amount_due / 100
    },
    success: false
  })

  console.warn(`[Stripe] Payment failed for ${email}: €${(amount_due / 100).toFixed(2)}`)
}
