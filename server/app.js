import express from 'express'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import csrf from 'csurf'
import { createSessionMiddleware } from './config/session.js'
import { createApiRouter } from './routes/index.js'
import { createStripeRouter } from './routes/stripe.js'
import { ensureDemoUsers } from './seeds/demoUsers.js'

export async function createApp(config) {
  if (!config?.sessionSecret) {
    throw new Error('Config inválida: sessionSecret em falta')
  }

  if (!config.isProd && config.exposeDemoUsers) {
    await ensureDemoUsers()
  }

  const app = express()

  app.use(
    helmet({
      contentSecurityPolicy: config.isProd ? {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
          fontSrc: ["'self'"],
          objectSrc: ["'none'"],
          mediaSrc: ["'self'"],
          frameSrc: ["'none'"]
        }
      } : false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      hsts: config.isProd ? {
        maxAge: 31536000, // 1 year
        includeSubDomains: true,
        preload: true
      } : false,
      noSniff: true,
      frameguard: { action: 'deny' },
      xssFilter: true,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
    })
  )

  const sessionRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: config.rateLimitMaxRequests ?? 1000,
    standardHeaders: true,
    legacyHeaders: false
  })

  app.set('trust proxy', 1)
  app.use(cookieParser(config.cookieSecret))
  app.use(cors({ origin: config.frontOrigin, credentials: true }))

  // Stripe webhook needs raw body and NO CSRF protection (external webhook)
  // Must be BEFORE express.json() and BEFORE CSRF middleware
  const stripeRouter = createStripeRouter(config)
  app.use('/webhook/stripe', express.raw({ type: 'application/json' }), stripeRouter)

  app.use(express.json({ limit: '6mb' }))
  app.use('/api', sessionRateLimiter)

  const sessionMiddleware = await createSessionMiddleware({
    redisUrl: config.redisUrl,
    sessionSecret: config.sessionSecret,
    isProd: config.isProd
  })
  app.use(sessionMiddleware)

  const csrfProtection = csrf({
    cookie: {
      key: config.csrfCookieName,
      httpOnly: true,
      sameSite: config.isProd ? 'strict' : 'lax',
      secure: config.isProd,
      signed: true
    }
  })

  app.use('/api', csrfProtection)

  app.use('/api', createApiRouter(config))

  app.use((err, req, res, next) => {
    if (err?.code === 'EBADCSRFTOKEN') {
      return res.status(403).json({
        error: 'Sessão inválida. Atualiza a página e tenta novamente.',
        code: 'EBADCSRFTOKEN'
      })
    }
    return next(err)
  })

  app.use((err, req, res, _next) => {
    console.error('Unhandled API error:', err)
    res.status(500).json({ error: 'Erro interno' })
  })

  return app
}
