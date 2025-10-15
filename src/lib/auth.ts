// src/lib/auth.ts
import sharedPlansData from '../../shared/plans.json' with { type: 'json' }
import { apiFetch, API_BASE_URL, invalidateCsrfToken } from './http'

export { API_BASE_URL } from './http'

export type PackId = 'starter' | 'pro' | 'agencias'
export type BillingCycle = 'monthly' | 'annual'
export type Plan = { id: PackId; name: string; features: string[] }

export type UserSubscription = {
  planId: PackId
  billing?: BillingCycle
  amount: number | null
  currency: 'EUR'
  startedAt: number
  cancelAt?: number | null
  status?: 'active' | 'cancel_pending' | string
}

export type UserProfile = {
  name?: string
  bio?: string
  birthDate?: string
  avatarUrl?: string
}

export type User = {
  email: string
  profile?: UserProfile
  subscription?: UserSubscription
} | null

const FALLBACK_PLANS: Plan[] = sharedPlansData.plans.map((plan) => ({
  id: plan.id as PackId,
  name: plan.name,
  features: plan.features
}))

export async function getPlans(): Promise<Plan[]> {
  try {
    const data = await apiFetch<Plan[]>('/api/plans')
    if (!Array.isArray(data)) throw new Error('Resposta inválida')
    return data
  } catch (err) {
    if (import.meta.env.DEV) {
      console.warn('[auth] Falha ao carregar planos da API, a usar fallback local.', err)
    }
    return FALLBACK_PLANS
  }
}

export async function checkoutComplete(
  email: string,
  password: string,
  planId: PackId,
  opts?: { billing?: BillingCycle; name?: string }
) {
  const billing = opts?.billing ?? 'monthly'
  const name = opts?.name
  const response = await apiFetch('/api/checkout', {
    method: 'POST',
    body: { email, password, planId, billing, name }
  }) as { ok: true; sessionUrl?: string; requiresContact?: boolean; message?: string }

  // For Agências plan or if no Stripe session, return immediately
  if (response.requiresContact || !response.sessionUrl) {
    return response
  }

  // For paid plans with Stripe, redirect to checkout
  if (response.sessionUrl) {
    window.location.href = response.sessionUrl
    // Return a pending state while redirect happens
    return new Promise(() => {}) as never
  }

  return response
}

export async function login(email: string, password: string) {
  return apiFetch('/api/login', {
    method: 'POST',
    body: { email, password }
  }) as Promise<{ ok: true; user: NonNullable<User> }>
}

export async function currentUser(): Promise<User> {
  const data = await apiFetch<User | null>('/api/me', { method: 'GET' }).catch(() => null)
  return data ?? null
}
export async function me() { return currentUser() }

export async function logout() {
  await apiFetch('/api/logout', { method: 'POST' })
  invalidateCsrfToken()
}

export async function updateSubscription(planId: PackId, billing: BillingCycle) {
  return apiFetch('/api/subscription/update', {
    method: 'POST',
    body: { planId, billing }
  }) as Promise<{ ok: true; nextChargeISO: string; amount: number | null }>
}

export async function cancelSubscription() {
  return apiFetch('/api/subscription/cancel', {
    method: 'POST'
  }) as Promise<{ ok: true; cancelAtISO: string }>
}

export async function deleteAccount() {
  return apiFetch('/api/account/delete', {
    method: 'DELETE'
  }) as Promise<{ ok: true; cancelAtISO: string }>
}

export async function requestPasswordReset(email: string) {
  return apiFetch('/api/password/forgot', {
    method: 'POST',
    body: { email }
  }) as Promise<{ ok: true; devToken?: string }>
}

export async function resetPassword(token: string, password: string) {
  return apiFetch('/api/password/reset', {
    method: 'POST',
    body: { token, password }
  }) as Promise<{ ok: true }>
}

export type UpgradeRequestPayload = {
  planTo: PackId
  name: string
  email: string
  phone?: string
  teamSize?: string
  preferredContact?: string
  notes?: string
}

export async function requestUpgrade(payload: UpgradeRequestPayload) {
  return apiFetch('/api/upgrade-request', {
    method: 'POST',
    body: payload
  }) as Promise<{ ok: true; ticketId: string }>
}

export type UpdateProfilePayload = {
  name: string
  bio?: string
  birthDate?: string
  avatarData?: string | null
}

export async function updateProfile(payload: UpdateProfilePayload) {
  return apiFetch('/api/profile/update', {
    method: 'POST',
    body: payload
  }) as Promise<{ ok: true; user: NonNullable<User> }>
}

export type DemoUser = {
  email: string
  password: string
  planId: PackId
  billing: BillingCycle
}

export async function getDemoUsers(): Promise<DemoUser[]> {
  try {
    const data = await apiFetch<unknown>('/api/demo-users')
    if (!Array.isArray(data)) return []
    return data.filter((entry): entry is DemoUser => {
      if (!entry || typeof entry !== 'object') return false
      const { email, password, planId, billing } = entry as Record<string, unknown>
      return (
        typeof email === 'string' &&
        typeof password === 'string' &&
        ['starter', 'pro', 'agencias'].includes(planId as string) &&
        ['monthly', 'annual'].includes(billing as string)
      )
    })
  } catch {
    return []
  }
}
