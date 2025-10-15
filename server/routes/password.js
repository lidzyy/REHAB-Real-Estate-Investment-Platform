import { Router } from 'express'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import { getUserByEmail, getAllUsers, updateUser, updateUserPasswordReset } from '../services/userService.js'
import { createToken, hashToken, timingSafeCompare } from '../services/tokenService.js'
import { RESET_TOKEN_TTL } from '../config/constants.js'
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '../utils/passwordPolicy.js'
import { logAuditEvent, AuditEvent, extractRequestMetadata } from '../utils/auditLog.js'
import { sendPasswordResetEmail } from '../services/emailService.js'

const BCRYPT_ROUNDS = 12

const requestResetSchema = z.object({
  email: z.string().min(3).max(200).trim().email().transform((value) => value.toLowerCase())
})

const confirmResetSchema = z.object({
  token: z.string().min(10).trim(),
  password: z
    .string()
    .min(8)
    .superRefine((value, ctx) => {
      if (!isStrongPassword(value)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: PASSWORD_POLICY_MESSAGE, path: ['password'] })
      }
    })
})

export function createPasswordRouter(config) {
  const router = Router()

  const passwordResetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 3, // 3 requests per window
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Demasiados pedidos de reset. Tenta novamente mais tarde.' }
  })

  router.post('/password/forgot', passwordResetLimiter, async (req, res) => {
    try {
      const parsed = requestResetSchema.safeParse(req.body)
      if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' })
      const { email } = parsed.data
      const user = await getUserByEmail(email)
      if (!user) return res.json({ ok: true })

      const token = createToken()
      const tokenHash = hashToken(token)
      const now = Date.now()
      await updateUserPasswordReset(email, {
        tokenHash,
        requestedAt: now,
        expiresAt: now + RESET_TOKEN_TTL
      })

      await logAuditEvent(AuditEvent.PASSWORD_RESET_REQUESTED, {
        email,
        ...extractRequestMetadata(req)
      })

      // Send password reset email
      const emailResult = await sendPasswordResetEmail({
        to: email,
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
      console.error('Password forgot failed:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.post('/password/reset', async (req, res) => {
    try {
      const parsed = confirmResetSchema.safeParse(req.body)
      if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' })
      const { token, password } = parsed.data
      const trimmedToken = token.trim()
      if (!trimmedToken) return res.status(400).json({ error: 'Token inválido' })
      const tokenHash = hashToken(trimmedToken)
      const allUsers = await getAllUsers()
      const now = Date.now()
      const user = allUsers.find((u) =>
        u.passwordReset?.tokenHash && timingSafeCompare(u.passwordReset.tokenHash, tokenHash)
      )
      if (!user) {
        await logAuditEvent(AuditEvent.PASSWORD_RESET_FAILED, {
          ...extractRequestMetadata(req),
          details: { reason: 'invalid_token' },
          success: false
        })
        return res.status(400).json({ error: 'Token inválido' })
      }
      if (user.passwordReset?.expiresAt && user.passwordReset.expiresAt < now) {
        await logAuditEvent(AuditEvent.PASSWORD_RESET_FAILED, {
          email: user.email,
          ...extractRequestMetadata(req),
          details: { reason: 'expired_token' },
          success: false
        })
        return res.status(400).json({ error: 'Token expirado' })
      }
      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
      await updateUser(user.email, { passwordHash, passwordReset: null })

      await logAuditEvent(AuditEvent.PASSWORD_RESET_COMPLETED, {
        email: user.email,
        ...extractRequestMetadata(req)
      })

      res.json({ ok: true })
    } catch (err) {
      console.error('Password reset failed:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  return router
}
