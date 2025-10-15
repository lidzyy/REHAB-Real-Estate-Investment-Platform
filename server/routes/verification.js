import { Router } from 'express'
import { z } from 'zod'
import rateLimit from 'express-rate-limit'
import { getUserByEmail, updateUserVerification, getAllUsers, isEmailVerified } from '../services/userService.js'
import { createToken, hashToken, timingSafeCompare } from '../services/tokenService.js'
import { VERIFICATION_TOKEN_TTL } from '../config/constants.js'
import { logAuditEvent, AuditEvent, extractRequestMetadata } from '../utils/auditLog.js'
import { sendVerificationEmail } from '../services/emailService.js'

const requestVerificationSchema = z.object({
  email: z.string().email()
})

const confirmVerificationSchema = z.object({
  token: z.string().min(10)
})

export function createVerificationRouter(config) {
  const router = Router()

  const verificationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 3, // 3 requests per window
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Demasiados pedidos de verificação. Tenta novamente mais tarde.' }
  })

  router.post('/verification/request', verificationLimiter, async (req, res) => {
    try {
      const parsed = requestVerificationSchema.safeParse(req.body)
      if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' })
      const { email } = parsed.data
      const uid = email.toLowerCase()
      const user = await getUserByEmail(uid)
      if (!user) return res.status(200).json({ ok: true })
      if (isEmailVerified(user)) {
        return res.json({ ok: true, alreadyVerified: true })
      }
      const token = createToken()
      const now = Date.now()
      await updateUserVerification(uid, {
        tokenHash: hashToken(token),
        requestedAt: now,
        expiresAt: now + VERIFICATION_TOKEN_TTL,
        verifiedAt: null
      })

      // Send verification email
      const emailResult = await sendVerificationEmail({
        to: uid,
        token,
        name: user.profile?.name,
        frontOrigin: config.frontOrigin,
        resendApiKey: config.email.resendApiKey,
        fromEmail: config.email.fromEmail
      })

      res.json({
        ok: true,
        ...(emailResult.devMode ? { devToken: emailResult.devToken } : {})
      })
    } catch (err) {
      console.error('Verification request failed:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.post('/verification/confirm', async (req, res) => {
    try {
      const parsed = confirmVerificationSchema.safeParse(req.body)
      if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' })
      const { token } = parsed.data
      const tokenHash = hashToken(token)
      const allUsers = await getAllUsers()
      const now = Date.now()
      const user = allUsers.find((u) => {
        return u.verification?.tokenHash && timingSafeCompare(u.verification.tokenHash, tokenHash)
      })
      if (!user) {
        await logAuditEvent(AuditEvent.INVALID_TOKEN, {
          ...extractRequestMetadata(req),
          details: { tokenType: 'verification' }
        })
        return res.status(400).json({ error: 'Token inválido' })
      }
      if (user.verification?.expiresAt && user.verification.expiresAt < now) {
        await logAuditEvent(AuditEvent.EXPIRED_TOKEN, {
          email: user.email,
          ...extractRequestMetadata(req),
          details: { tokenType: 'verification' }
        })
        return res.status(400).json({ error: 'Token expirado' })
      }
      await updateUserVerification(user.email, {
        tokenHash: null,
        requestedAt: user.verification?.requestedAt ?? null,
        expiresAt: null,
        verifiedAt: now
      })

      await logAuditEvent(AuditEvent.EMAIL_VERIFIED, {
        email: user.email,
        ...extractRequestMetadata(req)
      })

      res.json({ ok: true })
    } catch (err) {
      console.error('Verification confirm failed:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  return router
}
