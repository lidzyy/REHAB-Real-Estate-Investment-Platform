import plansData from '../../shared/plans.json' with { type: 'json' }

export function getPlans() {
  return plansData.plans.map(({ id, name, features }) => ({ id, name, features }))
}

export function priceFor(planId, billing) {
  if (planId === 'agencias') {
    return { amount: null, currency: 'EUR' }
  }

  const plan = plansData.plans.find((p) => p.id === planId)
  if (!plan || !plan.pricing) {
    throw new Error(`Pricing configurado em falta para o plano ${planId}`)
  }
  const billingKey = billing === 'annual' ? 'annual' : 'monthly'
  const pricing = plan.pricing[billingKey]

  if (!pricing) {
    throw new Error(`Pricing para ${planId}/${billingKey} não definido`)
  }

  return pricing
}
