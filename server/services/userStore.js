import { promises as fs } from 'fs'
import { DATA_DIR, USERS_FILE, LEGACY_USERS_FILE } from '../utils/paths.js'
import { priceFor } from './planService.js'
import { withFileLock } from '../utils/fileLock.js'

function ensureVerificationShape(user) {
  if (!user.verification) return user
  const { tokenHash, requestedAt, expiresAt, verifiedAt } = user.verification
  user.verification = {
    tokenHash: tokenHash ?? null,
    requestedAt: requestedAt ?? null,
    expiresAt: expiresAt ?? null,
    verifiedAt: verifiedAt ?? null
  }
  return user
}

function normaliseSubscription(sub, fallbackPlanId, fallbackBilling, createdAt) {
  const planId = sub?.planId ?? fallbackPlanId ?? 'starter'
  const billing = sub?.billing ?? fallbackBilling ?? 'monthly'
  const { amount: baseAmount, currency } = priceFor(planId, billing)
  const amount = typeof sub?.amount === 'number' ? sub.amount : baseAmount
  const startedAt = sub?.startedAt ?? createdAt ?? Date.now()
  let cancelAt = sub?.cancelAt ?? null
  if (cancelAt !== null && cancelAt !== undefined) {
    if (typeof cancelAt === 'string') {
      const parsed = Date.parse(cancelAt)
      cancelAt = Number.isFinite(parsed) ? parsed : null
    } else if (typeof cancelAt !== 'number') {
      cancelAt = null
    }
  }
  const normalised = {
    planId,
    billing,
    amount,
    currency,
    startedAt
  }
  if (planId === 'agencias') {
    normalised.amount = null
  }
  if (typeof cancelAt === 'number') {
    normalised.cancelAt = cancelAt
    normalised.status = cancelAt > Date.now() ? 'cancel_pending' : 'cancelled'
  } else if (sub?.status) {
    normalised.status = sub.status
  }
  return normalised
}

function purgeCancelledUsers(db) {
  const now = Date.now()
  let changed = false
  for (const email of Object.keys(db.users)) {
    const user = db.users[email]
    const cancelAt = user?.subscription?.cancelAt
    if (typeof cancelAt === 'number') {
      if (cancelAt <= now) {
        delete db.users[email]
        changed = true
        console.log(`[subscription] Conta ${email} removida após cancelamento efectivo.`)
      } else {
        user.subscription.status = 'cancel_pending'
      }
    }
  }
  return { db, changed }
}

function normaliseDb(raw) {
  if (!raw || typeof raw !== 'object') return { users: {} }

  if (Array.isArray(raw)) {
    return raw.reduce((acc, entry) => {
      if (!entry || typeof entry !== 'object') return acc
      const email = String(entry.email ?? '').trim().toLowerCase()
      if (!email) return acc
      const createdAt = entry.createdAt ?? Date.now()
      const planId = entry.subscription?.planId ?? (['starter', 'pro', 'agencias'].includes(entry.role) ? entry.role : 'starter')
      const billing = entry.subscription?.billing ?? 'monthly'
      const subscription = normaliseSubscription(entry.subscription, planId, billing, createdAt)

      const user = {
        email,
        passwordHash: entry.passwordHash,
        profile: entry.profile ?? (entry.name ? { name: entry.name } : undefined),
        subscription,
        createdAt,
        verification: entry.verification ?? {
          tokenHash: null,
          requestedAt: null,
          expiresAt: null,
          verifiedAt: entry.emailVerified ? Date.now() : null
        },
        passwordReset: entry.passwordReset ?? null
      }
      ensureVerificationShape(user)
      acc.users[email] = user
      return acc
    }, { users: {} })
  }

  const sourceUsers = !raw.users || typeof raw.users !== 'object' || Array.isArray(raw.users)
    ? {}
    : raw.users

  const users = {}
  for (const [key, value] of Object.entries(sourceUsers)) {
    if (!value || typeof value !== 'object') continue
    const email = String(value.email ?? key).trim().toLowerCase()
    if (!email) continue
    const planId = value.subscription?.planId ?? value.planId ?? 'starter'
    const billing = value.subscription?.billing ?? 'monthly'
    const subscription = normaliseSubscription(value.subscription, planId, billing, value.createdAt)
    const user = { ...value, email, subscription }
    ensureVerificationShape(user)
    if (user.passwordReset === undefined) user.passwordReset = null
    users[email] = user
  }

  return { users }
}

export async function readUsers() {
  const sources = [USERS_FILE, LEGACY_USERS_FILE]
  for (const file of sources) {
    try {
      const raw = await fs.readFile(file, 'utf8')
      const parsed = JSON.parse(raw)
      let normalised = normaliseDb(parsed)
      const purgeResult = purgeCancelledUsers(normalised)
      normalised = purgeResult.db
      if (file !== USERS_FILE && Object.keys(normalised.users).length > 0) {
        await writeUsers(normalised)
      } else if (purgeResult.changed) {
        await writeUsers(normalised)
      }
      return normalised
    } catch (err) {
      if (err?.code !== 'ENOENT') {
        console.warn(`Falha ao ler base de dados de utilizadores (${file}):`, err)
      }
    }
  }
  return { users: {} }
}

export async function writeUsers(db) {
  // Use file locking to prevent race conditions
  await withFileLock(USERS_FILE, async () => {
    await fs.mkdir(DATA_DIR, { recursive: true })
    await fs.writeFile(USERS_FILE, JSON.stringify(db, null, 2) + '\n')
  })
}

export function serializeUser(user) {
  ensureVerificationShape(user)
  return {
    email: user.email,
    profile: user.profile,
    subscription: user.subscription
  }
}

export function isEmailVerified(user) {
  // Email verification removed - all users are considered verified
  return true
}

export function ensureUserVerificationShape(user) {
  return ensureVerificationShape(user)
}
