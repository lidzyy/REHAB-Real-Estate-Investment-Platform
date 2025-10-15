// server/createUser.js
import { promises as fs } from 'fs'
import bcrypt from 'bcryptjs'
import { DATA_DIR, USERS_FILE } from './utils/paths.js'
import { getPricingSnapshot } from './services/subscriptionService.js'
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from './utils/passwordPolicy.js'

function normaliseEmail(email) {
  return String(email).trim().toLowerCase()
}

function parseArgs() {
  const [,, rawEmail, password, rawPlan, rawBilling] = process.argv
  if (!rawEmail || !password) {
    console.error('Uso: npm run user:add -- email password [starter|pro|agencias] [monthly|annual]')
    process.exit(1)
  }

  const email = normaliseEmail(rawEmail)
  const planId = ['starter', 'pro', 'agencias'].includes((rawPlan || '').toLowerCase())
    ? (rawPlan || '').toLowerCase()
    : 'starter'
  const billing = ['monthly', 'annual'].includes((rawBilling || '').toLowerCase())
    ? (rawBilling || '').toLowerCase()
    : 'monthly'

  if (planId === 'agencias' && rawBilling) {
    console.warn('Plano "agencias" não usa ciclo de faturação; argumento ignorado.')
  }

  return { email, password, planId, billing }
}

async function readDb() {
  try {
    const raw = await fs.readFile(USERS_FILE, 'utf-8')
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { users: {} }
    }
    if (!parsed.users || typeof parsed.users !== 'object') {
      parsed.users = {}
    }
    return parsed
  } catch {
    return { users: {} }
  }
}

async function writeDb(db) {
  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.writeFile(USERS_FILE, JSON.stringify(db, null, 2) + '\n', 'utf-8')
}

async function main() {
  const { email, password, planId, billing } = parseArgs()
  const db = await readDb()
  const now = Date.now()
  const existing = db.users[email]

  if (!isStrongPassword(password)) {
    console.error(PASSWORD_POLICY_MESSAGE)
    process.exit(1)
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const price = planId === 'agencias' ? { amount: null, currency: 'EUR' } : getPricingSnapshot(planId, billing)
  const defaultName = email.split('@')[0]

  const subscription = planId === 'agencias'
    ? { planId, amount: null, currency: 'EUR', startedAt: existing?.subscription?.startedAt ?? now }
    : {
        planId,
        billing,
        amount: price.amount,
        currency: price.currency,
        startedAt: existing?.subscription?.startedAt ?? now
      }

  db.users[email] = {
    ...existing,
    email,
    passwordHash,
    profile: existing?.profile ?? { name: defaultName },
    subscription,
    createdAt: existing?.createdAt ?? now,
    verification: {
      tokenHash: null,
      requestedAt: existing?.verification?.requestedAt ?? null,
      expiresAt: null,
      verifiedAt: existing?.verification?.verifiedAt ?? now
    },
    passwordReset: existing?.passwordReset ?? null
  }

  await writeDb(db)

  const action = existing ? 'Utilizador atualizado' : 'Utilizador criado'
  const planDisplay = planId === 'agencias' ? planId : `${planId}/${billing}`
  console.log(`${action}: ${email} (${planDisplay})`)
}

main().catch((err) => {
  console.error('Erro ao criar/atualizar utilizador:', err)
  process.exit(1)
})
