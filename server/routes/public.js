import { Router } from 'express'
import { getPlans } from '../services/planService.js'
import { getDemoUsersFixture } from '../seeds/demoUsers.js'

export function createPublicRouter(config) {
  const router = Router()

  router.get('/health', (_req, res) => res.json({ ok: true }))

  router.get('/plans', (_req, res) => {
    res.json(getPlans())
  })

  router.get('/csrf-token', (req, res) => {
    res.json({ token: req.csrfToken() })
  })

  router.get('/demo-users', (_req, res) => {
    if (config.isProd || !config.exposeDemoUsers) {
      return res.json([])
    }
    res.json(
      getDemoUsersFixture().map((user) => ({
        email: user.email,
        password: user.password,
        planId: user.planId,
        billing: user.billing ?? 'monthly'
      }))
    )
  })

  return router
}
