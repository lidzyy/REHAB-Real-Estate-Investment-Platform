// src/lib/pricing.ts
export type BillingCycle = 'monthly' | 'annual'
export type PackId = 'starter' | 'pro' | 'agencias'

export const PRICING = {
  starter: {
    monthly: { original: 69.99, current: 49.00, discountPct: 30, label: '€/mês' },
    annual:  { original: 588.00, current: 490.00, discountPct: 17, equivMonthly: 40.83, label: '€/ano' }
  },
  pro: {
    monthly: { original: 129.99, current: 99.00, discountPct: 24, label: '€/mês' },
    annual:  { original: 1188.00, current: 990.00, discountPct: 17, equivMonthly: 82.50, label: '€/ano' }
  }
} as const

export function priceFor(planId: PackId, billing: BillingCycle): { amount: number|null; currency: 'EUR' } {
  if (planId === 'agencias') return { amount: null, currency: 'EUR' }
  const p = PRICING[planId]
  const amount = billing === 'monthly' ? p.monthly.current : p.annual.current
  return { amount, currency: 'EUR' }
}
