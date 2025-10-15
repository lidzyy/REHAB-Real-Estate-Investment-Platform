import { Router } from 'express'
import { getUserByEmail, updateUserSubscription } from '../services/userService.js'
import { nextChargeDateForBilling } from '../services/subscriptionService.js'

export function createAccountRouter(config) {
  const router = Router()

  router.delete('/account/delete', async (req, res) => {
    try {
      const uid = req.session?.userEmail
      if (!uid) return res.status(401).json({ error: 'Sessão inválida' })

      const user = await getUserByEmail(uid)
      if (!user || !user.subscription) return res.status(404).json({ error: 'Conta não encontrada' })

      if (typeof user.subscription.cancelAt === 'number' && user.subscription.cancelAt > Date.now()) {
        return res.json({ ok: true, cancelAtISO: new Date(user.subscription.cancelAt).toISOString() })
      }

      const billing = user.subscription.billing ?? 'monthly'
      const cancelDate = nextChargeDateForBilling(billing)

      await updateUserSubscription(uid, {
        ...user.subscription,
        cancelAt: cancelDate.getTime(),
        status: 'cancel_pending'
      })

      res.json({ ok: true, cancelAtISO: cancelDate.toISOString() })
    } catch (err) {
      console.error('Account delete failed:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  return router
}
