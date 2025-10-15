import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import rateLimit from 'express-rate-limit'
import { getUserByEmail, createUser, serializeUser, isEmailVerified } from '../services/userService.js'
import { priceFor } from '../services/planService.js'
import { isStrongPassword, containsPersonalInfo, PASSWORD_POLICY_MESSAGE } from '../utils/passwordPolicy.js'
import { logAuditEvent, AuditEvent, extractRequestMetadata } from '../utils/auditLog.js'
import { sanitizeEmail } from '../utils/sanitize.js'
import { getStripeInstance, createCheckoutSession } from '../services/stripeService.js'

const BCRYPT_ROUNDS = 12

const strongPasswordSchema = z
  .string()
  .min(12)
  .max(128)
  .superRefine((value, ctx) => {
    if (!isStrongPassword(value)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: PASSWORD_POLICY_MESSAGE })
    }
  })

const checkoutSchema = z.object({
  email: z.string().email(),
  password: strongPasswordSchema,
  planId: z.enum(['starter', 'pro', 'agencias']),
  billing: z.string().optional(),
  name: z.string().trim().max(120).optional()
}).superRefine((data, ctx) => {
  if (data.planId !== 'agencias') {
    if (!data.billing) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Ciclo obrigatório', path: ['billing'] })
    } else if (!['monthly', 'annual'].includes(data.billing)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Ciclo inválido', path: ['billing'] })
    }
  }
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
})

export function createAuthRouter(config) {
  const router = Router()

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Demasiadas tentativas de login. Tenta novamente dentro de alguns minutos.' }
  })

  router.post('/checkout', async (req, res) => {
    try {
      const parsed = checkoutSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() })
      }
      const { email, password, planId, billing, name } = parsed.data

      // Check if password contains personal information
      if (containsPersonalInfo(password, email, name)) {
        return res.status(400).json({
          error: 'A password não pode conter partes do seu email ou nome.',
          code: 'PASSWORD_CONTAINS_PERSONAL_INFO'
        })
      }

      const uid = sanitizeEmail(email)
      const existingUser = await getUserByEmail(uid)
      if (existingUser) return res.status(409).json({ error: 'Conta já existente' })

      // For Agências plan, just create the account without payment
      if (planId === 'agencias') {
        const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
        const displayName = name && name.length ? name : uid.split('@')[0]
        const now = Date.now()

        await createUser({
          email: uid,
          passwordHash,
          profile: { name: displayName },
          subscription: {
            planId,
            amount: null,
            currency: 'EUR',
            startedAt: now,
            status: 'pending_contact'
          },
          verification: {
            tokenHash: null,
            requestedAt: null,
            expiresAt: null,
            verifiedAt: now
          },
          passwordReset: null
        })

        await logAuditEvent(AuditEvent.ACCOUNT_CREATED, {
          email: uid,
          ...extractRequestMetadata(req),
          details: { planId: 'agencias' }
        })

        return res.json({
          ok: true,
          message: 'Conta criada. Entraremos em contacto para orçamento.',
          requiresContact: true
        })
      }

      // For paid plans, check if we're in development mode
      const isDevelopment = process.env.NODE_ENV === 'development'

      if (isDevelopment) {
        // In development, create account immediately without Stripe
        const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
        const displayName = name && name.length ? name : uid.split('@')[0]
        const priceData = priceFor(planId, billing ?? 'monthly')
        const now = Date.now()

        await createUser({
          email: uid,
          passwordHash,
          profile: { name: displayName },
          subscription: {
            planId,
            billing: billing ?? 'monthly',
            amount: priceData.amount,
            currency: priceData.currency,
            startedAt: now,
            status: 'active'
          },
          verification: {
            tokenHash: null,
            requestedAt: null,
            expiresAt: null,
            verifiedAt: now
          },
          passwordReset: null
        })

        await logAuditEvent(AuditEvent.ACCOUNT_CREATED, {
          email: uid,
          ...extractRequestMetadata(req),
          details: { planId, devMode: true }
        })

        return res.json({
          ok: true,
          message: 'Conta criada com sucesso (modo desenvolvimento)',
          devMode: true
        })
      }

      // For production, create Stripe Checkout Session
      if (!config.stripe.enabled) {
        return res.status(503).json({
          error: 'Pagamentos temporariamente indisponíveis. Tenta novamente mais tarde.'
        })
      }

      const stripe = getStripeInstance(config.stripe.secretKey)
      const priceData = priceFor(planId, billing ?? 'monthly')

      // Store pending checkout data in session
      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
      const displayName = name && name.length ? name : uid.split('@')[0]

      req.session.pendingCheckout = {
        email: uid,
        passwordHash,
        name: displayName,
        planId,
        billing: billing ?? 'monthly'
      }

      const successUrl = `${config.frontOrigin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`
      const cancelUrl = `${config.frontOrigin}/checkout/cancel`

      const session = await createCheckoutSession(stripe, {
        email: uid,
        planId,
        billing: billing ?? 'monthly',
        amount: priceData.amount,
        currency: priceData.currency,
        successUrl,
        cancelUrl,
        metadata: {
          email: uid,
          name: displayName,
          passwordHash,
          planId,
          billing: billing ?? 'monthly'
        }
      })

      await logAuditEvent(AuditEvent.ACCOUNT_CREATED, {
        email: uid,
        ...extractRequestMetadata(req),
        details: { planId, stripeSessionId: session.id }
      })

      res.json({
        ok: true,
        sessionId: session.id,
        sessionUrl: session.url
      })
    } catch (e) {
      console.error('Checkout failed:', e)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.post('/login', loginLimiter, async (req, res) => {
    try {
      const parsed = loginSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos' })
      }
      const { email, password } = parsed.data
      const uid = sanitizeEmail(email)
      const u = await getUserByEmail(uid)
      const metadata = extractRequestMetadata(req)

      if (!u) {
        await logAuditEvent(AuditEvent.LOGIN_FAILURE, {
          email: uid,
          ...metadata,
          details: { reason: 'user_not_found' },
          success: false
        })
        return res.status(401).json({ error: 'Credenciais inválidas' })
      }

      // Email verification removed - accounts are active after payment

      const ok = await bcrypt.compare(password, u.passwordHash)
      if (!ok) {
        await logAuditEvent(AuditEvent.LOGIN_FAILURE, {
          email: uid,
          ...metadata,
          details: { reason: 'invalid_password' },
          success: false
        })
        return res.status(401).json({ error: 'Credenciais inválidas' })
      }

      // Regenerate session after successful login to prevent session fixation
      const oldSessionId = req.session.id
      req.session.regenerate((err) => {
        if (err) {
          console.error('Session regeneration failed:', err)
          return res.status(500).json({ error: 'Erro interno' })
        }

        req.session.userEmail = uid

        logAuditEvent(AuditEvent.LOGIN_SUCCESS, {
          email: uid,
          ...metadata,
          details: { oldSessionId }
        })

        res.json({ ok: true, user: serializeUser(u) })
      })
    } catch (err) {
      console.error('Login failed:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.post('/logout', async (req, res) => {
    const email = req.session?.userEmail
    const metadata = extractRequestMetadata(req)

    req.session.destroy((err) => {
      if (err) {
        console.error('Logout failed:', err)
        return res.status(500).json({ error: 'Erro interno' })
      }

      if (email) {
        logAuditEvent(AuditEvent.LOGOUT, {
          email,
          ...metadata
        })
      }

      res.json({ ok: true })
    })
  })

  router.get('/me', async (req, res) => {
    try {
      const uid = req.session?.userEmail
      if (!uid) return res.status(204).end()
      const u = await getUserByEmail(uid)
      if (!u) return res.status(204).end()
      res.json(serializeUser(u))
    } catch (err) {
      console.error('Failed to get current user:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  return router
}
