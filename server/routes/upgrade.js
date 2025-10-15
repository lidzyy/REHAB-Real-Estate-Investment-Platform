import { Router } from 'express'
import { z } from 'zod'
import { promises as fs } from 'fs'
import crypto from 'crypto'
import { getUserByEmail } from '../services/userService.js'
import { normalizePlanId } from '../services/subscriptionService.js'
import { DATA_DIR, UPGRADE_REQUESTS_FILE } from '../utils/paths.js'

const upgradeRequestSchema = z.object({
  planTo: z.enum(['starter', 'pro', 'agencias']),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(40).optional(),
  teamSize: z.string().trim().max(60).optional(),
  preferredContact: z.string().trim().max(60).optional(),
  notes: z.string().trim().max(600).optional()
})

const trimOrNull = (value) => {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function createUpgradeRouter() {
  const router = Router()

  router.post('/upgrade-request', async (req, res) => {
    try {
      const userEmail = req.session?.userEmail
      if (!userEmail) return res.status(401).json({ error: 'Sessão inválida' })

      const parsed = upgradeRequestSchema.safeParse(req.body)
      if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' })

      const payload = parsed.data
      const uid = typeof userEmail === 'string' ? userEmail.toLowerCase() : userEmail
      const user = await getUserByEmail(uid)
      const planFrom = normalizePlanId(user?.subscription?.planId)
      const planTo = normalizePlanId(payload.planTo)

      const requestUuid = typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : crypto.randomBytes(16).toString('hex')
      const requestId = `UPG-${requestUuid.slice(0, 8).toUpperCase()}`

      const entry = {
        requestId,
        createdAt: new Date().toISOString(),
        userEmail,
        planFrom,
        planTo,
        name: payload.name,
        email: payload.email,
        phone: trimOrNull(payload.phone),
        teamSize: trimOrNull(payload.teamSize),
        preferredContact: trimOrNull(payload.preferredContact),
        notes: trimOrNull(payload.notes)
      }

      try {
        await fs.mkdir(DATA_DIR, { recursive: true })
        await fs.appendFile(UPGRADE_REQUESTS_FILE, JSON.stringify(entry) + '\n', 'utf8')
      } catch (err) {
        console.error('Upgrade request log write failed:', err)
      }

      res.json({ ok: true, ticketId: requestId })
    } catch (err) {
      console.error('Upgrade request failure:', err)
      res.status(500).json({ error: 'Erro interno ao registar o pedido de upgrade.' })
    }
  })

  return router
}
