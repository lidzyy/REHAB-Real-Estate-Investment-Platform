import bcrypt from 'bcryptjs'
import fixture from './demoUsers.json' with { type: 'json' }
import { getUserByEmail, createUser, updateUser } from '../services/userService.js'
import { getPricingSnapshot } from '../services/subscriptionService.js'

export function getDemoUsersFixture() {
  return Array.isArray(fixture?.users) ? fixture.users : []
}

export async function ensureDemoUsers() {
  const seeds = getDemoUsersFixture()
  if (seeds.length === 0) return []

  const now = Date.now()

  for (const seed of seeds) {
    const email = String(seed.email ?? '').trim().toLowerCase()
    const password = String(seed.password ?? '')
    if (!email || !password) continue

    const planId = ['starter', 'pro', 'agencias'].includes(seed.planId) ? seed.planId : 'starter'
    const billing = seed.billing === 'annual' ? 'annual' : 'monthly'
    const price = getPricingSnapshot(planId, billing)
    const existing = await getUserByEmail(email)

    const passwordHash = await bcrypt.hash(password, 10)
    const subscription = planId === 'agencias'
      ? {
          planId,
          amount: null,
          currency: 'EUR',
          startedAt: existing?.subscription?.startedAt ?? now,
          status: 'active'
        }
      : {
          planId,
          billing,
          amount: price.amount,
          currency: price.currency,
          startedAt: existing?.subscription?.startedAt ?? now,
          status: 'active'
        }

    const userData = {
      email,
      passwordHash,
      profile: existing?.profile ?? { name: email.split('@')[0] },
      subscription,
      verification: {
        tokenHash: null,
        requestedAt: existing?.verification?.requestedAt ?? null,
        expiresAt: null,
        verifiedAt: existing?.verification?.verifiedAt ?? now
      },
      passwordReset: existing?.passwordReset ?? null
    }

    if (existing) {
      await updateUser(email, userData)
    } else {
      await createUser(userData)
    }
  }

  return seeds
}
