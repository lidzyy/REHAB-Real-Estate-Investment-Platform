export interface SharedPlanPricing {
  amount: number | null
  currency: 'EUR'
}

export interface SharedPlan {
  id: 'starter' | 'pro' | 'agencias'
  name: string
  features: string[]
  pricing: {
    monthly?: SharedPlanPricing
    annual?: SharedPlanPricing
  } | null
}

export interface SharedPlansData {
  plans: SharedPlan[]
}

declare const data: SharedPlansData
export default data
