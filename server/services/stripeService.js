import Stripe from 'stripe'

let stripeInstance = null

/**
 * Get or create Stripe instance
 * @param {string} secretKey - Stripe secret key
 * @returns {Stripe} Stripe instance
 */
export function getStripeInstance(secretKey) {
  if (!stripeInstance) {
    if (!secretKey) {
      throw new Error('Stripe secret key is required')
    }
    stripeInstance = new Stripe(secretKey, {
      apiVersion: '2024-12-18.acacia',
      typescript: false
    })
  }
  return stripeInstance
}

/**
 * Create a Stripe Checkout Session
 * @param {Object} params - Session parameters
 * @param {string} params.email - Customer email
 * @param {string} params.planId - Plan ID (starter, pro, agencias)
 * @param {string} params.billing - Billing cycle (monthly, annual)
 * @param {number} params.amount - Amount in cents
 * @param {string} params.currency - Currency code
 * @param {string} params.successUrl - Success redirect URL
 * @param {string} params.cancelUrl - Cancel redirect URL
 * @param {Object} params.metadata - Additional metadata
 * @returns {Promise<Object>} Checkout session
 */
export async function createCheckoutSession(stripe, {
  email,
  planId,
  billing,
  amount,
  currency,
  successUrl,
  cancelUrl,
  metadata = {}
}) {
  // Plan names mapping
  const planNames = {
    starter: 'Starter',
    pro: 'Pro',
    agencias: 'Agências'
  }

  const billingInterval = billing === 'annual' ? 'year' : 'month'

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: currency.toLowerCase(),
          product_data: {
            name: `Plano ${planNames[planId] || planId}`,
            description: `Subscrição ${billing === 'annual' ? 'anual' : 'mensal'} - rehab`
          },
          unit_amount: Math.round(amount * 100), // Convert to cents
          recurring: {
            interval: billingInterval,
            interval_count: 1
          }
        },
        quantity: 1
      }
    ],
    mode: 'subscription',
    customer_email: email,
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      planId,
      billing,
      ...metadata
    },
    allow_promotion_codes: true,
    billing_address_collection: 'auto',
    subscription_data: {
      metadata: {
        planId,
        billing
      }
    }
  })

  return session
}

/**
 * Cancel a Stripe subscription
 * @param {Stripe} stripe - Stripe instance
 * @param {string} subscriptionId - Stripe subscription ID
 * @param {boolean} immediately - Cancel immediately or at period end
 * @returns {Promise<Object>} Cancelled subscription
 */
export async function cancelSubscription(stripe, subscriptionId, immediately = false) {
  if (immediately) {
    return await stripe.subscriptions.cancel(subscriptionId)
  } else {
    return await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true
    })
  }
}

/**
 * Reactivate a cancelled subscription
 * @param {Stripe} stripe - Stripe instance
 * @param {string} subscriptionId - Stripe subscription ID
 * @returns {Promise<Object>} Updated subscription
 */
export async function reactivateSubscription(stripe, subscriptionId) {
  return await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: false
  })
}

/**
 * Get subscription details
 * @param {Stripe} stripe - Stripe instance
 * @param {string} subscriptionId - Stripe subscription ID
 * @returns {Promise<Object>} Subscription details
 */
export async function getSubscription(stripe, subscriptionId) {
  return await stripe.subscriptions.retrieve(subscriptionId)
}

/**
 * Update subscription plan
 * @param {Stripe} stripe - Stripe instance
 * @param {string} subscriptionId - Stripe subscription ID
 * @param {string} newPriceId - New Stripe price ID
 * @returns {Promise<Object>} Updated subscription
 */
export async function updateSubscriptionPlan(stripe, subscriptionId, newPriceId) {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId)

  return await stripe.subscriptions.update(subscriptionId, {
    items: [{
      id: subscription.items.data[0].id,
      price: newPriceId
    }],
    proration_behavior: 'always_invoice'
  })
}

/**
 * Create Stripe prices for plans (run once during setup)
 * @param {Stripe} stripe - Stripe instance
 * @param {Array} plans - Plans configuration
 * @returns {Promise<Object>} Created prices mapped by plan and billing
 */
export async function createStripePrices(stripe, plans) {
  const prices = {}

  for (const plan of plans) {
    if (plan.id === 'agencias') continue // Skip agency plan

    prices[plan.id] = {}

    for (const [billing, priceData] of Object.entries(plan.pricing)) {
      const product = await stripe.products.create({
        name: `Plano ${plan.name}`,
        description: plan.features.join(', ')
      })

      const price = await stripe.prices.create({
        product: product.id,
        currency: priceData.currency.toLowerCase(),
        unit_amount: Math.round(priceData.amount * 100),
        recurring: {
          interval: billing === 'annual' ? 'year' : 'month',
          interval_count: 1
        },
        metadata: {
          planId: plan.id,
          billing
        }
      })

      prices[plan.id][billing] = {
        priceId: price.id,
        productId: product.id
      }
    }
  }

  return prices
}

/**
 * Construct Stripe webhook event from raw body
 * @param {string|Buffer} rawBody - Raw request body
 * @param {string} signature - Stripe signature header
 * @param {string} webhookSecret - Webhook secret
 * @returns {Stripe.Event} Verified Stripe event
 */
export function constructWebhookEvent(stripe, rawBody, signature, webhookSecret) {
  return stripe.webhooks.constructEvent(rawBody, signature, webhookSecret)
}
