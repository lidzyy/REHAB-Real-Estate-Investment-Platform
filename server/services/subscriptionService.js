import { priceFor } from './planService.js'

export function nextChargeDateForBilling(billing) {
  const base = new Date()
  if (billing === 'annual') {
    base.setFullYear(base.getFullYear() + 1)
  } else {
    base.setMonth(base.getMonth() + 1)
  }
  return base
}

export function normalizePlanId(planId) {
  return ['starter', 'pro', 'agencias'].includes(planId) ? planId : 'starter'
}

export function getPricingSnapshot(planId, billing) {
  return priceFor(planId, billing)
}
