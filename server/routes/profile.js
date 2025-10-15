import { Router } from 'express'
import { z } from 'zod'
import { getUserByEmail, updateUserProfile, serializeUser } from '../services/userService.js'
import { sanitizeProfile } from '../utils/sanitize.js'
import { logAuditEvent, AuditEvent, extractRequestMetadata } from '../utils/auditLog.js'

const dataUrlRegex = /^data:(image\/[a-zA-Z0-9.+-]+);base64,/
const MAX_AVATAR_BYTES = 4 * 1024 * 1024

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  bio: z.string().trim().max(400).optional(),
  birthDate: z.string().trim().max(10).optional(),
  avatarData: z.union([z.string().trim(), z.null()]).optional(),
}).superRefine((data, ctx) => {
  if (data.birthDate) {
    if (data.birthDate.length === 0) return
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.birthDate)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Data inválida', path: ['birthDate'] })
    }
  }
  if (typeof data.avatarData === 'string') {
    if (!dataUrlRegex.test(data.avatarData)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Formato de imagem inválido', path: ['avatarData'] })
      return
    }
    const base64Part = data.avatarData.split(',')[1] ?? ''
    const estimatedBytes = Math.ceil((base64Part.length * 3) / 4)
    if (estimatedBytes > MAX_AVATAR_BYTES) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Imagem acima de 4MB', path: ['avatarData'] })
    }
  }
})

export function createProfileRouter() {
  const router = Router()

  router.post('/profile/update', async (req, res) => {
    try {
      const uid = req.session?.userEmail
      if (!uid) return res.status(401).json({ error: 'Sessão inválida' })

      const parsed = profileUpdateSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() })
      }

      const user = await getUserByEmail(uid)
      if (!user) return res.status(404).json({ error: 'Utilizador não encontrado' })

      const { name, bio, birthDate, avatarData } = parsed.data

      // Sanitize all profile data to prevent XSS
      const sanitized = sanitizeProfile({ name, bio })

      const profileUpdate = {
        name: sanitized.name,
        bio: sanitized.bio && sanitized.bio.length ? sanitized.bio : undefined,
        birthDate: birthDate && birthDate.length ? birthDate : undefined
      }

      if (avatarData === null) {
        profileUpdate.avatarUrl = null
      } else if (typeof avatarData === 'string') {
        profileUpdate.avatarUrl = avatarData
      }

      await updateUserProfile(uid, profileUpdate)

      await logAuditEvent(AuditEvent.PROFILE_UPDATED, {
        email: uid,
        ...extractRequestMetadata(req),
        details: { fields: ['name', bio ? 'bio' : null, birthDate ? 'birthDate' : null, avatarData !== undefined ? 'avatar' : null].filter(Boolean) }
      })

      const updatedUser = await getUserByEmail(uid)
      res.json({ ok: true, user: serializeUser(updatedUser) })
    } catch (err) {
      console.error('Profile update failed:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  return router
}
