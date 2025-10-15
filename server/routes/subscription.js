import { Router } from 'express'
import { z } from 'zod'
import { getUserByEmail, updateUserSubscription, deleteUser } from '../services/userService.js'
import { priceFor } from '../services/planService.js'
import { nextChargeDateForBilling } from '../services/subscriptionService.js'

const subscriptionUpdateSchema = z.object({
  planId: z.enum(['starter', 'pro', 'agencias']),
  billing: z.enum(['monthly', 'annual'])
})

const subscriptionCancelSchema = z.object({})

export function createSubscriptionRouter() {
  const router = Router()

  router.post('/subscription/update', async (req, res) => {
    try {
      const uid = req.session?.userEmail
      if (!uid) return res.status(401).json({ error: 'Sessão inválida' })
      const parsed = subscriptionUpdateSchema.safeParse(req.body)
      if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' })

      const { planId, billing } = parsed.data
      const user = await getUserByEmail(uid)
      if (!user) return res.status(401).json({ error: 'Sessão inválida' })

      const { amount, currency } = priceFor(planId, billing)
      const now = Date.now()

      const updatedSubscription = {
        planId,
        billing,
        amount,
        currency,
        startedAt: user.subscription?.startedAt ?? now,
        updatedAt: now,
        status: 'active'
      }

      await updateUserSubscription(uid, updatedSubscription)

      const nextCharge = nextChargeDateForBilling(billing)

      res.json({
        ok: true,
        nextChargeISO: nextCharge.toISOString(),
        amount
      })
    } catch (err) {
      console.error('Subscription update failed:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.post('/subscription/cancel', async (req, res) => {
    try {
      const uid = req.session?.userEmail
      if (!uid) return res.status(401).json({ error: 'Sessão inválida' })
      const parsed = subscriptionCancelSchema.safeParse(req.body ?? {})
      if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' })

      const user = await getUserByEmail(uid)
      if (!user || !user.subscription) return res.status(400).json({ error: 'Sem subscrição ativa' })

      if (typeof user.subscription.cancelAt === 'number' && user.subscription.cancelAt > Date.now()) {
        return res.json({ ok: true, cancelAtISO: new Date(user.subscription.cancelAt).toISOString() })
      }

      const billing = user.subscription.billing ?? 'monthly'
      const cancelDate = nextChargeDateForBilling(billing)
      const cancelAt = cancelDate.getTime()

      const updatedSubscription = {
        ...user.subscription,
        cancelAt,
        status: 'cancel_pending'
      }

      await updateUserSubscription(uid, updatedSubscription)

      res.json({ ok: true, cancelAtISO: cancelDate.toISOString() })
    } catch (err) {
      console.error('Subscription cancel failed:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.post('/subscription/delete-account', async (req, res) => {
    try {
      const uid = req.session?.userEmail
      if (!uid) return res.status(401).json({ error: 'Sessão inválida' })

      const user = await getUserByEmail(uid)
      if (!user) return res.status(404).json({ error: 'Conta não encontrada' })

      await deleteUser(uid)

      if (req.session) {
        await new Promise((resolve) => {
          req.session.destroy((err) => {
            if (err) {
              console.warn('Falha a destruir sessão após apagar conta:', err)
            }
            resolve()
          })
        })
      }
      const clearOpts = {
        path: '/',
        httpOnly: true,
        sameSite: req.secure ? 'strict' : 'lax',
        secure: req.secure,
      }
      res.clearCookie('rehab.sid', clearOpts)

      res.json({ ok: true })
    } catch (err) {
      console.error('Account delete failed:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  return router
}
