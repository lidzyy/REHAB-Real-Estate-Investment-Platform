import { Router } from 'express'
import { createPublicRouter } from './public.js'
import { createAuthRouter } from './auth.js'
import { createSubscriptionRouter } from './subscription.js'
import { createSupportRouter } from './support.js'
import { createUpgradeRouter } from './upgrade.js'
import { createProfileRouter } from './profile.js'
import { createPasswordRouter } from './password.js'
import { createAccountRouter } from './account.js'
import { createObrasRouter } from './obras.js'

export function createApiRouter(config) {
  const router = Router()

  router.use(createPublicRouter(config))
  router.use(createAuthRouter(config))
  router.use(createSubscriptionRouter())
  router.use(createSupportRouter())
  router.use(createUpgradeRouter())
  router.use(createProfileRouter())
  router.use(createAccountRouter(config))
  router.use(createPasswordRouter(config))
  router.use(createObrasRouter())

  return router
}
