import { Router } from 'express'
import { z } from 'zod'
import {
  getUserObras,
  saveUserObras,
  addProject,
  updateProject,
  deleteProject,
  addContractor,
  updateContractor,
  deleteContractor,
  addBudget,
  updateBudget,
  deleteBudget,
  addTask,
  updateTask,
  deleteTask,
  addPayment,
  updatePayment,
  deletePayment
} from '../services/obraStore.js'

// Validation schemas
const projectSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000),
  startDate: z.string(),
  endDate: z.string(),
  totalBudget: z.number().min(0),
  progress: z.number().min(0).max(100),
  risk: z.enum(['low', 'medium', 'high']),
  status: z.enum(['planning', 'in_progress', 'completed', 'on_hold'])
})

const contractorSchema = z.object({
  name: z.string().min(1).max(200),
  nif: z.string().regex(/^\d{9}$/),
  email: z.string().email(),
  phone: z.string(),
  specialties: z.array(z.string()),
  license: z.string().max(100),
  insurance: z.string().max(100),
  rating: z.number().min(0).max(5),
  status: z.enum(['active', 'inactive', 'blocked']),
  documents: z.array(z.string()).optional().default([])
})

const budgetItemSchema = z.object({
  description: z.string().min(1),
  quantity: z.number().positive(),
  unit: z.string(),
  unitPrice: z.number().min(0),
  iva: z.number().min(0).max(100)
})

const budgetSchema = z.object({
  projectId: z.string(),
  contractorId: z.string(),
  items: z.array(budgetItemSchema),
  status: z.enum(['proposed', 'approved', 'paid'])
})

const taskSchema = z.object({
  projectId: z.string(),
  title: z.string().min(1).max(200),
  description: z.string().max(1000),
  responsibleId: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  estimatedCost: z.number().min(0),
  progress: z.number().min(0).max(100),
  status: z.enum(['pending', 'in_progress', 'completed', 'delayed'])
})

const paymentSchema = z.object({
  projectId: z.string(),
  contractorId: z.string(),
  budgetId: z.string(),
  milestone: z.string().min(1),
  percentage: z.number().min(0).max(100),
  amount: z.number().min(0),
  date: z.string(),
  notes: z.string().max(1000).optional().default('')
})

export function createObrasRouter() {
  const router = Router()

  // Middleware to check authentication
  const requireAuth = (req, res, next) => {
    const userEmail = req.session?.userEmail
    if (!userEmail) {
      return res.status(401).json({ error: 'Sessão inválida' })
    }
    req.userEmail = userEmail
    next()
  }

  // Get all obras data for user
  router.get('/obras', requireAuth, async (req, res) => {
    try {
      const data = await getUserObras(req.userEmail)
      res.json(data)
    } catch (err) {
      console.error('Erro ao obter obras:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  // Save all obras data (bulk update)
  router.post('/obras', requireAuth, async (req, res) => {
    try {
      const data = await saveUserObras(req.userEmail, req.body)
      res.json(data)
    } catch (err) {
      console.error('Erro ao guardar obras:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  // Projects endpoints
  router.post('/obras/projects', requireAuth, async (req, res) => {
    try {
      const parsed = projectSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() })
      }
      const project = await addProject(req.userEmail, parsed.data)
      res.json(project)
    } catch (err) {
      console.error('Erro ao criar projeto:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.put('/obras/projects/:id', requireAuth, async (req, res) => {
    try {
      const parsed = projectSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() })
      }
      const project = await updateProject(req.userEmail, req.params.id, parsed.data)
      res.json(project)
    } catch (err) {
      if (err.message === 'Project not found') {
        return res.status(404).json({ error: 'Projeto não encontrado' })
      }
      console.error('Erro ao atualizar projeto:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.delete('/obras/projects/:id', requireAuth, async (req, res) => {
    try {
      await deleteProject(req.userEmail, req.params.id)
      res.json({ success: true })
    } catch (err) {
      console.error('Erro ao eliminar projeto:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  // Contractors endpoints
  router.post('/obras/contractors', requireAuth, async (req, res) => {
    try {
      const parsed = contractorSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() })
      }
      const contractor = await addContractor(req.userEmail, parsed.data)
      res.json(contractor)
    } catch (err) {
      console.error('Erro ao criar empreiteiro:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.put('/obras/contractors/:id', requireAuth, async (req, res) => {
    try {
      const parsed = contractorSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() })
      }
      const contractor = await updateContractor(req.userEmail, req.params.id, parsed.data)
      res.json(contractor)
    } catch (err) {
      if (err.message === 'Contractor not found') {
        return res.status(404).json({ error: 'Empreiteiro não encontrado' })
      }
      console.error('Erro ao atualizar empreiteiro:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.delete('/obras/contractors/:id', requireAuth, async (req, res) => {
    try {
      await deleteContractor(req.userEmail, req.params.id)
      res.json({ success: true })
    } catch (err) {
      console.error('Erro ao eliminar empreiteiro:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  // Budgets endpoints
  router.post('/obras/budgets', requireAuth, async (req, res) => {
    try {
      const parsed = budgetSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() })
      }
      const budget = await addBudget(req.userEmail, parsed.data)
      res.json(budget)
    } catch (err) {
      console.error('Erro ao criar orçamento:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.put('/obras/budgets/:id', requireAuth, async (req, res) => {
    try {
      const parsed = budgetSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() })
      }
      const budget = await updateBudget(req.userEmail, req.params.id, parsed.data)
      res.json(budget)
    } catch (err) {
      if (err.message === 'Budget not found') {
        return res.status(404).json({ error: 'Orçamento não encontrado' })
      }
      console.error('Erro ao atualizar orçamento:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.delete('/obras/budgets/:id', requireAuth, async (req, res) => {
    try {
      await deleteBudget(req.userEmail, req.params.id)
      res.json({ success: true })
    } catch (err) {
      console.error('Erro ao eliminar orçamento:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  // Tasks endpoints
  router.post('/obras/tasks', requireAuth, async (req, res) => {
    try {
      const parsed = taskSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() })
      }
      const task = await addTask(req.userEmail, parsed.data)
      res.json(task)
    } catch (err) {
      console.error('Erro ao criar tarefa:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.put('/obras/tasks/:id', requireAuth, async (req, res) => {
    try {
      const parsed = taskSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() })
      }
      const task = await updateTask(req.userEmail, req.params.id, parsed.data)
      res.json(task)
    } catch (err) {
      if (err.message === 'Task not found') {
        return res.status(404).json({ error: 'Tarefa não encontrada' })
      }
      console.error('Erro ao atualizar tarefa:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.delete('/obras/tasks/:id', requireAuth, async (req, res) => {
    try {
      await deleteTask(req.userEmail, req.params.id)
      res.json({ success: true })
    } catch (err) {
      console.error('Erro ao eliminar tarefa:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  // Payments endpoints
  router.post('/obras/payments', requireAuth, async (req, res) => {
    try {
      const parsed = paymentSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() })
      }
      const payment = await addPayment(req.userEmail, parsed.data)
      res.json(payment)
    } catch (err) {
      console.error('Erro ao criar pagamento:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.put('/obras/payments/:id', requireAuth, async (req, res) => {
    try {
      const parsed = paymentSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() })
      }
      const payment = await updatePayment(req.userEmail, req.params.id, parsed.data)
      res.json(payment)
    } catch (err) {
      if (err.message === 'Payment not found') {
        return res.status(404).json({ error: 'Pagamento não encontrado' })
      }
      console.error('Erro ao atualizar pagamento:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  router.delete('/obras/payments/:id', requireAuth, async (req, res) => {
    try {
      await deletePayment(req.userEmail, req.params.id)
      res.json({ success: true })
    } catch (err) {
      console.error('Erro ao eliminar pagamento:', err)
      res.status(500).json({ error: 'Erro interno' })
    }
  })

  return router
}
