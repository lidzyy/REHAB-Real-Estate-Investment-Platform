export function createAppConfig() {
  const isProd = process.env.NODE_ENV === 'production'
  const port = Number(process.env.PORT ?? 3001)
  const frontOrigin = process.env.FRONT_ORIGIN || 'http://localhost:5173'
  const redisUrl = process.env.REDIS_URL || null
  const sessionSecret = process.env.SESSION_SECRET || 'dev-secret-change-me'
  const cookieSecret = process.env.COOKIE_SECRET || sessionSecret
  const csrfCookieName = process.env.CSRF_COOKIE_NAME || 'rehab.csrf'
  const openAi = {
    apiUrl: process.env.OPENAI_API_URL || 'https://api.openai.com/v1/chat/completions',
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini'
  }
  const exposeDemoUsers = process.env.EXPOSE_DEMO_USERS !== 'false'
  const rateLimitMaxRequestsEnv = process.env.API_RATE_LIMIT_MAX
  const rateLimitMaxRequests = rateLimitMaxRequestsEnv != null ? Number(rateLimitMaxRequestsEnv) : undefined

  // Stripe configuration
  const stripe = {
    secretKey: process.env.STRIPE_SECRET_KEY,
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    enabled: !!process.env.STRIPE_SECRET_KEY
  }

  // Email configuration
  const email = {
    resendApiKey: process.env.RESEND_API_KEY,
    fromEmail: process.env.EMAIL_FROM || 'REHAB <noreply@rehab.pt>',
    enabled: !!process.env.RESEND_API_KEY
  }

  return {
    isProd,
    port,
    frontOrigin,
    redisUrl,
    sessionSecret,
    cookieSecret,
    csrfCookieName,
    openAi,
    exposeDemoUsers,
    rateLimitMaxRequests,
    stripe,
    email
  }
}
