import { Router } from 'express'
import { z } from 'zod'
import { promises as fs } from 'fs'
import crypto from 'crypto'
import { DATA_DIR, SUPPORT_LOG_FILE } from '../utils/paths.js'

const supportChatSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().trim().min(1).max(2000)
  })).min(1).max(10)
})

export function createSupportRouter() {
  const router = Router()

  router.post('/support/chat', async (req, res) => {
    try {
      if (!req.session?.userEmail) return res.status(401).json({ error: 'Sessão inválida' })

      const parsed = supportChatSchema.safeParse(req.body)
      if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' })

      const ticketUuid = typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : crypto.randomBytes(16).toString('hex')
      const ticketId = `SUP-${ticketUuid.slice(0, 8).toUpperCase()}`

      const entry = {
        ticketId,
        createdAt: new Date().toISOString(),
        userEmail: req.session.userEmail,
        messages: parsed.data.messages
      }

      try {
        await fs.mkdir(DATA_DIR, { recursive: true })
        await fs.appendFile(SUPPORT_LOG_FILE, JSON.stringify(entry) + '\n', 'utf8')
      } catch (err) {
        console.error('Support log write failed:', err)
      }

      const cannedResponse = `Olá! ☺️ De momento o suporte automático está em modo demonstração.\n\nRegistámos o teu pedido com o ticket ${ticketId} e a nossa equipa humana responde-te por email nas próximas horas.\n\nSe precisares de algo urgente, envia um email para suporte@rehab.pt.`

      res.json({ message: { role: 'assistant', content: cannedResponse }, ticketId })
    } catch (err) {
      console.error('Support chat failure:', err)
      res.status(500).json({ error: 'Erro interno no suporte automático' })
    }
  })

  return router
}
