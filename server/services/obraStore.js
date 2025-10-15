import { promises as fs } from 'fs'
import { DATA_DIR, OBRAS_FILE } from '../utils/paths.js'
import { withFileLock } from '../utils/fileLock.js'

/**
 * Data structure for obras database:
 * {
 *   users: {
 *     "user@email.com": {
 *       projects: [...],
 *       contractors: [...],
 *       budgets: [...],
 *       tasks: [...],
 *       payments: [...]
 *     }
 *   }
 * }
 */

function normaliseDb(raw) {
  if (!raw || typeof raw !== 'object') {
    return { users: {} }
  }

  // Ensure users object exists
  if (!raw.users || typeof raw.users !== 'object' || Array.isArray(raw.users)) {
    return { users: {} }
  }

  const users = {}
  for (const [email, userData] of Object.entries(raw.users)) {
    if (!userData || typeof userData !== 'object') continue

    users[email] = {
      projects: Array.isArray(userData.projects) ? userData.projects : [],
      contractors: Array.isArray(userData.contractors) ? userData.contractors : [],
      budgets: Array.isArray(userData.budgets) ? userData.budgets : [],
      tasks: Array.isArray(userData.tasks) ? userData.tasks : [],
      payments: Array.isArray(userData.payments) ? userData.payments : []
    }
  }

  return { users }
}

export async function readObras() {
  try {
    const raw = await fs.readFile(OBRAS_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return normaliseDb(parsed)
  } catch (err) {
    if (err?.code === 'ENOENT') {
      // File doesn't exist yet, return empty db
      return { users: {} }
    }
    console.warn('Falha ao ler base de dados de obras:', err)
    return { users: {} }
  }
}

export async function writeObras(db) {
  await withFileLock(OBRAS_FILE, async () => {
    await fs.mkdir(DATA_DIR, { recursive: true })
    await fs.writeFile(OBRAS_FILE, JSON.stringify(db, null, 2) + '\n')
  })
}

// Helper functions for CRUD operations

export async function getUserObras(email) {
  const db = await readObras()
  if (!db.users[email]) {
    db.users[email] = {
      projects: [],
      contractors: [],
      budgets: [],
      tasks: [],
      payments: []
    }
  }
  return db.users[email]
}

export async function saveUserObras(email, data) {
  const db = await readObras()
  db.users[email] = {
    projects: Array.isArray(data.projects) ? data.projects : [],
    contractors: Array.isArray(data.contractors) ? data.contractors : [],
    budgets: Array.isArray(data.budgets) ? data.budgets : [],
    tasks: Array.isArray(data.tasks) ? data.tasks : [],
    payments: Array.isArray(data.payments) ? data.payments : []
  }
  await writeObras(db)
  return db.users[email]
}

// Individual entity CRUD operations

export async function addProject(email, project) {
  const obras = await getUserObras(email)
  obras.projects.push({ ...project, id: Date.now().toString() })
  await saveUserObras(email, obras)
  return obras.projects[obras.projects.length - 1]
}

export async function updateProject(email, projectId, updatedProject) {
  const obras = await getUserObras(email)
  const index = obras.projects.findIndex(p => p.id === projectId)
  if (index === -1) throw new Error('Project not found')
  obras.projects[index] = { ...updatedProject, id: projectId }
  await saveUserObras(email, obras)
  return obras.projects[index]
}

export async function deleteProject(email, projectId) {
  const obras = await getUserObras(email)
  obras.projects = obras.projects.filter(p => p.id !== projectId)
  await saveUserObras(email, obras)
  return { success: true }
}

export async function addContractor(email, contractor) {
  const obras = await getUserObras(email)
  obras.contractors.push({ ...contractor, id: Date.now().toString() })
  await saveUserObras(email, obras)
  return obras.contractors[obras.contractors.length - 1]
}

export async function updateContractor(email, contractorId, updatedContractor) {
  const obras = await getUserObras(email)
  const index = obras.contractors.findIndex(c => c.id === contractorId)
  if (index === -1) throw new Error('Contractor not found')
  obras.contractors[index] = { ...updatedContractor, id: contractorId }
  await saveUserObras(email, obras)
  return obras.contractors[index]
}

export async function deleteContractor(email, contractorId) {
  const obras = await getUserObras(email)
  obras.contractors = obras.contractors.filter(c => c.id !== contractorId)
  await saveUserObras(email, obras)
  return { success: true }
}

export async function addBudget(email, budget) {
  const obras = await getUserObras(email)
  const newBudget = {
    ...budget,
    id: Date.now().toString(),
    createdAt: new Date().toISOString()
  }
  obras.budgets.push(newBudget)
  await saveUserObras(email, obras)
  return newBudget
}

export async function updateBudget(email, budgetId, updatedBudget) {
  const obras = await getUserObras(email)
  const index = obras.budgets.findIndex(b => b.id === budgetId)
  if (index === -1) throw new Error('Budget not found')
  obras.budgets[index] = { ...updatedBudget, id: budgetId }
  await saveUserObras(email, obras)
  return obras.budgets[index]
}

export async function deleteBudget(email, budgetId) {
  const obras = await getUserObras(email)
  obras.budgets = obras.budgets.filter(b => b.id !== budgetId)
  await saveUserObras(email, obras)
  return { success: true }
}

export async function addTask(email, task) {
  const obras = await getUserObras(email)
  obras.tasks.push({ ...task, id: Date.now().toString() })
  await saveUserObras(email, obras)
  return obras.tasks[obras.tasks.length - 1]
}

export async function updateTask(email, taskId, updatedTask) {
  const obras = await getUserObras(email)
  const index = obras.tasks.findIndex(t => t.id === taskId)
  if (index === -1) throw new Error('Task not found')
  obras.tasks[index] = { ...updatedTask, id: taskId }
  await saveUserObras(email, obras)
  return obras.tasks[index]
}

export async function deleteTask(email, taskId) {
  const obras = await getUserObras(email)
  obras.tasks = obras.tasks.filter(t => t.id !== taskId)
  await saveUserObras(email, obras)
  return { success: true }
}

export async function addPayment(email, payment) {
  const obras = await getUserObras(email)
  obras.payments.push({ ...payment, id: Date.now().toString() })
  await saveUserObras(email, obras)
  return obras.payments[obras.payments.length - 1]
}

export async function updatePayment(email, paymentId, updatedPayment) {
  const obras = await getUserObras(email)
  const index = obras.payments.findIndex(p => p.id === paymentId)
  if (index === -1) throw new Error('Payment not found')
  obras.payments[index] = { ...updatedPayment, id: paymentId }
  await saveUserObras(email, obras)
  return obras.payments[index]
}

export async function deletePayment(email, paymentId) {
  const obras = await getUserObras(email)
  obras.payments = obras.payments.filter(p => p.id !== paymentId)
  await saveUserObras(email, obras)
  return { success: true }
}
