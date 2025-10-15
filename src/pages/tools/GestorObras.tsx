import React, { useState, useEffect } from 'react'
import { ToolLayout } from '@/components/ToolLayout'
import { PlanGate } from '@/components/PlanGate'
import { http } from '@/lib/http'

// Types
type ContractorStatus = 'active' | 'inactive' | 'blocked'
type BudgetStatus = 'proposed' | 'approved' | 'paid'
type RiskLevel = 'low' | 'medium' | 'high'
type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'delayed'

interface Contractor {
  id: string
  name: string
  nif: string
  email: string
  phone: string
  specialties: string[]
  license: string
  insurance: string
  rating: number
  status: ContractorStatus
  documents: string[]
}

interface BudgetItem {
  id: string
  description: string
  quantity: number
  unit: string
  unitPrice: number
  iva: number
}

interface Budget {
  id: string
  projectId: string
  contractorId: string
  items: BudgetItem[]
  status: BudgetStatus
  createdAt: string
  approvedAt?: string
  paidAt?: string
}

interface Task {
  id: string
  projectId: string
  title: string
  description: string
  responsibleId: string
  startDate: string
  endDate: string
  estimatedCost: number
  progress: number
  status: TaskStatus
}

interface Payment {
  id: string
  projectId: string
  contractorId: string
  budgetId: string
  milestone: string
  percentage: number
  amount: number
  date: string
  notes: string
}

interface Project {
  id: string
  name: string
  description: string
  startDate: string
  endDate: string
  totalBudget: number
  progress: number
  risk: RiskLevel
  status: 'planning' | 'in_progress' | 'completed' | 'on_hold'
}

type View = 'projects' | 'contractors' | 'budgets' | 'tasks' | 'payments'

export default function GestorObras() {
  const [view, setView] = useState<View>('projects')
  const [projects, setProjects] = useState<Project[]>([])
  const [contractors, setContractors] = useState<Contractor[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [payments, setPayments] = useState<Payment[]>([])

  // Modal states
  const [showProjectModal, setShowProjectModal] = useState(false)
  const [showContractorModal, setShowContractorModal] = useState(false)
  const [showBudgetModal, setShowBudgetModal] = useState(false)
  const [showTaskModal, setShowTaskModal] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)

  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [editingContractor, setEditingContractor] = useState<Contractor | null>(null)
  const [loading, setLoading] = useState(true)

  // Load data from API on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await http.get<{
          projects: Project[]
          contractors: Contractor[]
          budgets: Budget[]
          tasks: Task[]
          payments: Payment[]
        }>('/api/obras')

        setProjects(data.projects || [])
        setContractors(data.contractors || [])
        setBudgets(data.budgets || [])
        setTasks(data.tasks || [])
        setPayments(data.payments || [])
      } catch (error) {
        console.error('Erro ao carregar dados:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  // Export functions
  const exportToCSV = () => {
    let csvContent = ''

    if (view === 'projects') {
      csvContent = 'Nome,Descrição,Data Início,Data Fim,Orçamento,Progresso,Risco,Status\n'
      projects.forEach(p => {
        csvContent += `"${p.name}","${p.description}",${p.startDate},${p.endDate},${p.totalBudget},${p.progress},${p.risk},${p.status}\n`
      })
    } else if (view === 'contractors') {
      csvContent = 'Nome,NIF,Email,Telefone,Especialidades,Alvará,Rating,Status\n'
      contractors.forEach(c => {
        csvContent += `"${c.name}",${c.nif},"${c.email}","${c.phone}","${c.specialties.join('; ')}",${c.license},${c.rating},${c.status}\n`
      })
    } else if (view === 'budgets') {
      csvContent = 'Obra,Fornecedor,Status,Total,Data Criação\n'
      budgets.forEach(b => {
        const project = projects.find(p => p.id === b.projectId)
        const contractor = contractors.find(c => c.id === b.contractorId)
        const total = b.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice * (1 + item.iva / 100)), 0)
        const projectName = project?.name || 'N/A'
        const contractorName = contractor?.name || 'N/A'
        csvContent += `"${projectName}","${contractorName}",${b.status},${total.toFixed(2)},${b.createdAt}\n`
      })
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `gestor-obras-${view}-${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const generatePDF = () => {
    alert('Funcionalidade de geração de PDF será implementada em breve.\n\nEsta função criará um relatório PDF completo com:\n- Resumo das obras\n- Orçamentos detalhados\n- Progresso das tarefas\n- Histórico de pagamentos')
  }

  const getRiskColor = (risk: RiskLevel) => {
    switch (risk) {
      case 'low': return 'text-green-400 bg-green-500/10'
      case 'medium': return 'text-yellow-400 bg-yellow-500/10'
      case 'high': return 'text-red-400 bg-red-500/10'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
      case 'approved':
      case 'completed':
      case 'in_progress':
        return 'text-green-400 bg-green-500/10'
      case 'proposed':
      case 'pending':
      case 'planning':
        return 'text-yellow-400 bg-yellow-500/10'
      case 'inactive':
      case 'blocked':
      case 'on_hold':
      case 'delayed':
        return 'text-red-400 bg-red-500/10'
      case 'paid':
        return 'text-cyan-400 bg-cyan-500/10'
      default:
        return 'text-slate-400 bg-slate-500/10'
    }
  }

  const handleSaveProject = async (project: Project) => {
    try {
      if (editingProject) {
        const updatedProject = await http.put<Project>(`/api/obras/projects/${project.id}`, project)
        setProjects(projects.map(p => p.id === updatedProject.id ? updatedProject : p))
      } else {
        const newProject = await http.post<Project>('/api/obras/projects', project)
        setProjects([...projects, newProject])
      }
      setShowProjectModal(false)
      setEditingProject(null)
    } catch (error) {
      console.error('Erro ao guardar projeto:', error)
      alert('Erro ao guardar projeto. Tenta novamente.')
    }
  }

  const handleSaveContractor = async (contractor: Contractor) => {
    try {
      if (editingContractor) {
        const updatedContractor = await http.put<Contractor>(`/api/obras/contractors/${contractor.id}`, contractor)
        setContractors(contractors.map(c => c.id === updatedContractor.id ? updatedContractor : c))
      } else {
        const newContractor = await http.post<Contractor>('/api/obras/contractors', contractor)
        setContractors([...contractors, newContractor])
      }
      setShowContractorModal(false)
      setEditingContractor(null)
    } catch (error) {
      console.error('Erro ao guardar empreiteiro:', error)
      alert('Erro ao guardar empreiteiro. Tenta novamente.')
    }
  }

  const handleSaveBudget = async (budget: Budget) => {
    try {
      const newBudget = await http.post<Budget>('/api/obras/budgets', budget)
      setBudgets([...budgets, newBudget])
      setShowBudgetModal(false)
    } catch (error) {
      console.error('Erro ao guardar orçamento:', error)
      alert('Erro ao guardar orçamento. Tenta novamente.')
    }
  }

  const handleSaveTask = async (task: Task) => {
    try {
      const newTask = await http.post<Task>('/api/obras/tasks', task)
      setTasks([...tasks, newTask])
      setShowTaskModal(false)
    } catch (error) {
      console.error('Erro ao guardar tarefa:', error)
      alert('Erro ao guardar tarefa. Tenta novamente.')
    }
  }

  const handleSavePayment = async (payment: Payment) => {
    try {
      const newPayment = await http.post<Payment>('/api/obras/payments', payment)
      setPayments([...payments, newPayment])
      setShowPaymentModal(false)
    } catch (error) {
      console.error('Erro ao guardar pagamento:', error)
      alert('Erro ao guardar pagamento. Tenta novamente.')
    }
  }

  if (loading) {
    return (
      <PlanGate minPlan="pro">
        <ToolLayout
          title="Gestor de Obras e Fornecedores"
          subtitle="Gestão completa de obras, empreiteiros, orçamentos e pagamentos"
        >
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-cyan-500 border-r-transparent"></div>
              <p className="mt-4 text-slate-400">A carregar dados...</p>
            </div>
          </div>
        </ToolLayout>
      </PlanGate>
    )
  }

  return (
    <PlanGate minPlan="pro">
      <ToolLayout
        title="Gestor de Obras e Fornecedores"
        subtitle="Gestão completa de obras, empreiteiros, orçamentos e pagamentos"
      >
        <div className="flex flex-col gap-6 lg:flex-row">
          {/* Sidebar */}
          <div className="w-full shrink-0 lg:w-64">
            <div className="rounded-xl border border-white/10 bg-slate-900/50 p-3">
              <div className="space-y-1">
                <button
                  onClick={() => setView('projects')}
                  className={`w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium transition ${
                    view === 'projects'
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  Obras
                </button>
                <button
                  onClick={() => setView('contractors')}
                  className={`w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium transition ${
                    view === 'contractors'
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  Empreiteiros
                </button>
                <button
                  onClick={() => setView('budgets')}
                  className={`w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium transition ${
                    view === 'budgets'
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  Orçamentos
                </button>
                <button
                  onClick={() => setView('tasks')}
                  className={`w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium transition ${
                    view === 'tasks'
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  Tarefas
                </button>
                <button
                  onClick={() => setView('payments')}
                  className={`w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium transition ${
                    view === 'payments'
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  Pagamentos
                </button>
              </div>

              <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
                <button
                  onClick={exportToCSV}
                  className="w-full rounded-lg bg-green-500/20 px-4 py-2.5 text-sm font-medium text-green-300 transition hover:bg-green-500/30"
                >
                  Exportar Excel
                </button>
                <button
                  onClick={generatePDF}
                  className="w-full rounded-lg bg-red-500/20 px-4 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-500/30"
                >
                  Gerar PDF
                </button>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            {/* Projects View */}
            {view === 'projects' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-slate-200">Obras</h2>
                  <button
                    onClick={() => {
                      setEditingProject(null)
                      setShowProjectModal(true)
                    }}
                    className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-cyan-600"
                  >
                    + Nova Obra
                  </button>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {projects.map(project => (
                    <div
                      key={project.id}
                      className="rounded-xl border border-white/10 bg-slate-900/50 p-5"
                    >
                      <div className="mb-3 flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-slate-200">
                            {project.name}
                          </h3>
                          <p className="mt-1 text-sm text-slate-400">
                            {project.description}
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            setEditingProject(project)
                            setShowProjectModal(true)
                          }}
                          className="text-slate-400 transition hover:text-cyan-400"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                      </div>

                      <div className="mb-3 space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-400">Progresso</span>
                          <span className="font-semibold text-slate-200">
                            {project.progress}%
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full bg-gradient-to-r from-cyan-500 to-fuchsia-500"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <div className="text-slate-400">Orçamento</div>
                          <div className="font-semibold text-slate-200">
                            €{project.totalBudget.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Prazo</div>
                          <div className="font-semibold text-slate-200">
                            {new Date(project.endDate).toLocaleDateString('pt-PT')}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <span
                          className={`rounded-lg px-2 py-1 text-xs font-medium ${getStatusColor(
                            project.status
                          )}`}
                        >
                          {project.status}
                        </span>
                        <span
                          className={`rounded-lg px-2 py-1 text-xs font-medium ${getRiskColor(
                            project.risk
                          )}`}
                        >
                          Risco {project.risk}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Contractors View */}
            {view === 'contractors' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-slate-200">Empreiteiros</h2>
                  <button
                    onClick={() => {
                      setEditingContractor(null)
                      setShowContractorModal(true)
                    }}
                    className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-cyan-600"
                  >
                    + Novo Empreiteiro
                  </button>
                </div>

                <div className="space-y-3">
                  {contractors.map(contractor => (
                    <div
                      key={contractor.id}
                      className="rounded-xl border border-white/10 bg-slate-900/50 p-5"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <h3 className="text-lg font-semibold text-slate-200">
                              {contractor.name}
                            </h3>
                            <span
                              className={`rounded-lg px-2 py-1 text-xs font-medium ${getStatusColor(
                                contractor.status
                              )}`}
                            >
                              {contractor.status}
                            </span>
                          </div>

                          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                            <div>
                              <div className="text-slate-400">NIF</div>
                              <div className="font-medium text-slate-200">
                                {contractor.nif}
                              </div>
                            </div>
                            <div>
                              <div className="text-slate-400">Email</div>
                              <div className="font-medium text-slate-200">
                                {contractor.email}
                              </div>
                            </div>
                            <div>
                              <div className="text-slate-400">Telefone</div>
                              <div className="font-medium text-slate-200">
                                {contractor.phone}
                              </div>
                            </div>
                            <div>
                              <div className="text-slate-400">Alvará</div>
                              <div className="font-medium text-slate-200">
                                {contractor.license}
                              </div>
                            </div>
                          </div>

                          <div className="mt-3">
                            <div className="text-sm text-slate-400">Especialidades</div>
                            <div className="mt-1 flex flex-wrap gap-2">
                              {contractor.specialties.map((spec, i) => (
                                <span
                                  key={i}
                                  className="rounded-lg bg-cyan-500/20 px-2 py-1 text-xs text-cyan-300"
                                >
                                  {spec}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="mt-3 flex items-center gap-2">
                            <span className="text-sm text-slate-400">Rating:</span>
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map(star => (
                                <span
                                  key={star}
                                  className={
                                    star <= contractor.rating
                                      ? 'text-yellow-400'
                                      : 'text-slate-600'
                                  }
                                >
                                  ★
                                </span>
                              ))}
                              <span className="ml-1 text-sm text-slate-300">
                                {contractor.rating.toFixed(1)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            setEditingContractor(contractor)
                            setShowContractorModal(true)
                          }}
                          className="text-slate-400 transition hover:text-cyan-400"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Budgets View */}
            {view === 'budgets' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-slate-200">Orçamentos</h2>
                  <button
                    onClick={() => setShowBudgetModal(true)}
                    className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-cyan-600"
                  >
                    + Novo Orçamento
                  </button>
                </div>

                {budgets.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-slate-900/50 p-12 text-center">
                    <p className="text-slate-400">
                      Nenhum orçamento registado. Clique em "Novo Orçamento" para começar.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {budgets.map(budget => {
                      const project = projects.find(p => p.id === budget.projectId)
                      const contractor = contractors.find(c => c.id === budget.contractorId)
                      const total = budget.items.reduce(
                        (sum, item) => sum + item.quantity * item.unitPrice * (1 + item.iva / 100),
                        0
                      )

                      return (
                        <div
                          key={budget.id}
                          className="rounded-xl border border-white/10 bg-slate-900/50 p-5"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3">
                                <h3 className="text-lg font-semibold text-slate-200">
                                  {project?.name || 'Obra não encontrada'}
                                </h3>
                                <span
                                  className={`rounded-lg px-2 py-1 text-xs font-medium ${getStatusColor(
                                    budget.status
                                  )}`}
                                >
                                  {budget.status}
                                </span>
                              </div>

                              <div className="mt-2 text-sm text-slate-400">
                                Fornecedor: {contractor?.name || 'N/A'}
                              </div>

                              <div className="mt-3">
                                <div className="text-lg font-bold text-slate-200">
                                  Total: €{total.toFixed(2)}
                                </div>
                                <div className="text-sm text-slate-400">
                                  {budget.items.length} item(s)
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Tasks View */}
            {view === 'tasks' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-slate-200">Tarefas</h2>
                  <button
                    onClick={() => setShowTaskModal(true)}
                    className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-cyan-600"
                  >
                    + Nova Tarefa
                  </button>
                </div>

                {tasks.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-slate-900/50 p-12 text-center">
                    <p className="text-slate-400">
                      Nenhuma tarefa registada. Clique em "Nova Tarefa" para começar.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {tasks.map(task => {
                      const project = projects.find(p => p.id === task.projectId)
                      const contractor = contractors.find(c => c.id === task.responsibleId)
                      const isOverdue = new Date(task.endDate) < new Date() && task.status !== 'completed'

                      return (
                        <div
                          key={task.id}
                          className={`rounded-xl border p-5 ${
                            isOverdue ? 'border-red-500/30 bg-red-500/5' : 'border-white/10 bg-slate-900/50'
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3">
                                <h3 className="text-lg font-semibold text-slate-200">
                                  {task.title}
                                </h3>
                                <span
                                  className={`rounded-lg px-2 py-1 text-xs font-medium ${getStatusColor(
                                    task.status
                                  )}`}
                                >
                                  {task.status}
                                </span>
                                {isOverdue && (
                                  <span className="rounded-lg bg-red-500/20 px-2 py-1 text-xs font-medium text-red-300">
                                    Atrasada
                                  </span>
                                )}
                              </div>

                              <div className="mt-2 text-sm text-slate-400">
                                {task.description}
                              </div>

                              <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
                                <div>
                                  <div className="text-slate-400">Obra</div>
                                  <div className="font-medium text-slate-200">
                                    {project?.name || 'N/A'}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-slate-400">Responsável</div>
                                  <div className="font-medium text-slate-200">
                                    {contractor?.name || 'N/A'}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-slate-400">Custo Previsto</div>
                                  <div className="font-medium text-slate-200">
                                    €{task.estimatedCost.toFixed(2)}
                                  </div>
                                </div>
                              </div>

                              <div className="mt-3">
                                <div className="flex items-center justify-between text-sm">
                                  <span className="text-slate-400">Progresso</span>
                                  <span className="font-semibold text-slate-200">
                                    {task.progress}%
                                  </span>
                                </div>
                                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-800">
                                  <div
                                    className="h-full bg-gradient-to-r from-cyan-500 to-fuchsia-500"
                                    style={{ width: `${task.progress}%` }}
                                  />
                                </div>
                              </div>

                              <div className="mt-3 flex items-center gap-4 text-sm text-slate-400">
                                <span>
                                  Início: {new Date(task.startDate).toLocaleDateString('pt-PT')}
                                </span>
                                <span>
                                  Fim: {new Date(task.endDate).toLocaleDateString('pt-PT')}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Payments View */}
            {view === 'payments' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-slate-200">Pagamentos</h2>
                  <button
                    onClick={() => setShowPaymentModal(true)}
                    className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-cyan-600"
                  >
                    + Novo Pagamento
                  </button>
                </div>

                {payments.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-slate-900/50 p-12 text-center">
                    <p className="text-slate-400">
                      Nenhum pagamento registado. Clique em "Novo Pagamento" para começar.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {payments.map(payment => {
                      const project = projects.find(p => p.id === payment.projectId)
                      const contractor = contractors.find(c => c.id === payment.contractorId)

                      return (
                        <div
                          key={payment.id}
                          className="rounded-xl border border-white/10 bg-slate-900/50 p-5"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3">
                                <h3 className="text-lg font-semibold text-slate-200">
                                  {payment.milestone}
                                </h3>
                                <span className="rounded-lg bg-green-500/20 px-2 py-1 text-xs font-medium text-green-300">
                                  {payment.percentage}%
                                </span>
                              </div>

                              <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
                                <div>
                                  <div className="text-slate-400">Obra</div>
                                  <div className="font-medium text-slate-200">
                                    {project?.name || 'N/A'}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-slate-400">Fornecedor</div>
                                  <div className="font-medium text-slate-200">
                                    {contractor?.name || 'N/A'}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-slate-400">Valor</div>
                                  <div className="text-lg font-bold text-green-400">
                                    €{payment.amount.toFixed(2)}
                                  </div>
                                </div>
                              </div>

                              <div className="mt-3 text-sm">
                                <span className="text-slate-400">Data: </span>
                                <span className="text-slate-200">
                                  {new Date(payment.date).toLocaleDateString('pt-PT')}
                                </span>
                              </div>

                              {payment.notes && (
                                <div className="mt-2 text-sm text-slate-400">
                                  {payment.notes}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Modals */}
        {showProjectModal && (
          <ProjectModal
            project={editingProject}
            onSave={handleSaveProject}
            onClose={() => {
              setShowProjectModal(false)
              setEditingProject(null)
            }}
          />
        )}

        {showContractorModal && (
          <ContractorModal
            contractor={editingContractor}
            onSave={handleSaveContractor}
            onClose={() => {
              setShowContractorModal(false)
              setEditingContractor(null)
            }}
          />
        )}

        {showBudgetModal && (
          <BudgetModal
            projects={projects}
            contractors={contractors}
            onSave={handleSaveBudget}
            onClose={() => setShowBudgetModal(false)}
          />
        )}

        {showTaskModal && (
          <TaskModal
            projects={projects}
            contractors={contractors}
            onSave={handleSaveTask}
            onClose={() => setShowTaskModal(false)}
          />
        )}

        {showPaymentModal && (
          <PaymentModal
            projects={projects}
            contractors={contractors}
            budgets={budgets}
            onSave={handleSavePayment}
            onClose={() => setShowPaymentModal(false)}
          />
        )}
      </ToolLayout>
    </PlanGate>
  )
}

// Validation functions
const validateNIF = (nif: string): boolean => {
  const cleanNIF = nif.replace(/\s/g, '')
  return /^\d{9}$/.test(cleanNIF)
}

const validatePhone = (phone: string): boolean => {
  const cleanPhone = phone.replace(/\s/g, '')
  return /^(\+351)?9\d{8}$/.test(cleanPhone) || /^(\+351)?2\d{8}$/.test(cleanPhone)
}

const validateEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

// Modal Components
function ProjectModal({
  project,
  onSave,
  onClose
}: {
  project: Project | null
  onSave: (project: Project) => Promise<void>
  onClose: () => void
}) {
  const [formData, setFormData] = useState<Project>(
    project || {
      id: '',
      name: '',
      description: '',
      startDate: '',
      endDate: '',
      totalBudget: 0,
      progress: 0,
      risk: 'low',
      status: 'planning'
    }
  )
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const newErrors: Record<string, string> = {}

    // Validate dates
    if (formData.startDate && formData.endDate && formData.endDate < formData.startDate) {
      newErrors.endDate = 'A data de fim deve ser posterior à data de início'
    }

    // Validate budget
    if (formData.totalBudget < 0) {
      newErrors.totalBudget = 'O orçamento não pode ser negativo'
    }

    // Validate progress
    if (formData.progress < 0 || formData.progress > 100) {
      newErrors.progress = 'O progresso deve estar entre 0 e 100'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    await onSave(formData)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-slate-900 p-6">
        <h3 className="text-xl font-semibold text-slate-200">
          {project ? 'Editar Obra' : 'Nova Obra'}
        </h3>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block text-sm text-slate-300">Nome da Obra</label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Descrição</label>
            <textarea
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              rows={3}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Data Início</label>
              <input
                type="date"
                value={formData.startDate}
                onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Data Fim</label>
              <input
                type="date"
                value={formData.endDate}
                onChange={e => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Orçamento Total (€)</label>
              <input
                type="number"
                value={formData.totalBudget || ''}
                onChange={e => {
                  setFormData({ ...formData, totalBudget: Number(e.target.value) })
                  setErrors({ ...errors, totalBudget: '' })
                }}
                className={`w-full rounded-lg border ${errors.totalBudget ? 'border-red-500' : 'border-white/10'} bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none`}
                required
                min="0"
              />
              {errors.totalBudget && <p className="mt-1 text-xs text-red-400">{errors.totalBudget}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Progresso (%)</label>
              <input
                type="number"
                value={formData.progress || ''}
                onChange={e => {
                  setFormData({ ...formData, progress: Number(e.target.value) })
                  setErrors({ ...errors, progress: '' })
                }}
                className={`w-full rounded-lg border ${errors.progress ? 'border-red-500' : 'border-white/10'} bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none`}
                required
                min="0"
                max="100"
              />
              {errors.progress && <p className="mt-1 text-xs text-red-400">{errors.progress}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Risco</label>
              <select
                value={formData.risk}
                onChange={e => setFormData({ ...formData, risk: e.target.value as RiskLevel })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              >
                <option value="low">Baixo</option>
                <option value="medium">Médio</option>
                <option value="high">Alto</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Status</label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              >
                <option value="planning">Planeamento</option>
                <option value="in_progress">Em Progresso</option>
                <option value="completed">Concluída</option>
                <option value="on_hold">Pausada</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-600"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-600"
            >
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ContractorModal({
  contractor,
  onSave,
  onClose
}: {
  contractor: Contractor | null
  onSave: (contractor: Contractor) => Promise<void>
  onClose: () => void
}) {
  const [formData, setFormData] = useState<Contractor>(
    contractor || {
      id: '',
      name: '',
      nif: '',
      email: '',
      phone: '',
      specialties: [],
      license: '',
      insurance: '',
      rating: 0,
      status: 'active',
      documents: []
    }
  )
  const [specialtyInput, setSpecialtyInput] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const newErrors: Record<string, string> = {}

    // Validate NIF
    if (!validateNIF(formData.nif)) {
      newErrors.nif = 'NIF deve ter 9 dígitos'
    }

    // Validate email
    if (!validateEmail(formData.email)) {
      newErrors.email = 'Email inválido'
    }

    // Validate phone
    if (!validatePhone(formData.phone)) {
      newErrors.phone = 'Número de telefone inválido (deve ser português)'
    }

    // Validate rating
    if (formData.rating < 0 || formData.rating > 5) {
      newErrors.rating = 'Rating deve estar entre 0 e 5'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    await onSave(formData)
  }

  const addSpecialty = () => {
    if (specialtyInput.trim()) {
      setFormData({
        ...formData,
        specialties: [...formData.specialties, specialtyInput.trim()]
      })
      setSpecialtyInput('')
    }
  }

  const removeSpecialty = (index: number) => {
    setFormData({
      ...formData,
      specialties: formData.specialties.filter((_, i) => i !== index)
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-slate-900 p-6">
        <h3 className="text-xl font-semibold text-slate-200">
          {contractor ? 'Editar Empreiteiro' : 'Novo Empreiteiro'}
        </h3>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block text-sm text-slate-300">Nome</label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">NIF</label>
              <input
                type="text"
                value={formData.nif}
                onChange={e => {
                  setFormData({ ...formData, nif: e.target.value })
                  setErrors({ ...errors, nif: '' })
                }}
                className={`w-full rounded-lg border ${errors.nif ? 'border-red-500' : 'border-white/10'} bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none`}
                placeholder="123456789"
                required
                maxLength={9}
              />
              {errors.nif && <p className="mt-1 text-xs text-red-400">{errors.nif}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={e => {
                  setFormData({ ...formData, email: e.target.value })
                  setErrors({ ...errors, email: '' })
                }}
                className={`w-full rounded-lg border ${errors.email ? 'border-red-500' : 'border-white/10'} bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none`}
                required
              />
              {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Telefone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={e => {
                  setFormData({ ...formData, phone: e.target.value })
                  setErrors({ ...errors, phone: '' })
                }}
                className={`w-full rounded-lg border ${errors.phone ? 'border-red-500' : 'border-white/10'} bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none`}
                placeholder="+351 912 345 678"
                required
              />
              {errors.phone && <p className="mt-1 text-xs text-red-400">{errors.phone}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Alvará</label>
              <input
                type="text"
                value={formData.license}
                onChange={e => setFormData({ ...formData, license: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Seguro</label>
            <input
              type="text"
              value={formData.insurance}
              onChange={e => setFormData({ ...formData, insurance: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Especialidades</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={specialtyInput}
                onChange={e => setSpecialtyInput(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && (e.preventDefault(), addSpecialty())}
                className="flex-1 rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                placeholder="Adicionar especialidade"
              />
              <button
                type="button"
                onClick={addSpecialty}
                className="rounded-lg bg-cyan-500 px-4 py-2 text-sm text-white hover:bg-cyan-600"
              >
                Adicionar
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {formData.specialties.map((spec, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-2 rounded-lg bg-cyan-500/20 px-3 py-1 text-sm text-cyan-300"
                >
                  {spec}
                  <button
                    type="button"
                    onClick={() => removeSpecialty(i)}
                    className="text-cyan-300 hover:text-cyan-100"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Rating (0-5)</label>
              <input
                type="number"
                value={formData.rating || ''}
                onChange={e => {
                  setFormData({ ...formData, rating: Number(e.target.value) })
                  setErrors({ ...errors, rating: '' })
                }}
                className={`w-full rounded-lg border ${errors.rating ? 'border-red-500' : 'border-white/10'} bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none`}
                required
                min="0"
                max="5"
              />
              {errors.rating && <p className="mt-1 text-xs text-red-400">{errors.rating}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Status</label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as ContractorStatus })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              >
                <option value="active">Ativo</option>
                <option value="inactive">Inativo</option>
                <option value="blocked">Bloqueado</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-600"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-600"
            >
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function BudgetModal({
  projects,
  contractors,
  onSave,
  onClose
}: {
  projects: Project[]
  contractors: Contractor[]
  onSave: (budget: Budget) => Promise<void>
  onClose: () => void
}) {
  const [formData, setFormData] = useState<Omit<Budget, 'id' | 'createdAt'>>({
    projectId: '',
    contractorId: '',
    items: [],
    status: 'proposed'
  })

  const [newItem, setNewItem] = useState<Omit<BudgetItem, 'id'>>({
    description: '',
    quantity: 1,
    unit: 'un',
    unitPrice: 0,
    iva: 23
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (formData.items.length === 0) {
      alert('Adicione pelo menos um item ao orçamento')
      return
    }
    await onSave(formData as Budget)
  }

  const addItem = () => {
    if (newItem.description && newItem.unitPrice > 0) {
      setFormData({
        ...formData,
        items: [...formData.items, { ...newItem, id: Date.now().toString() }]
      })
      setNewItem({
        description: '',
        quantity: 1,
        unit: 'un',
        unitPrice: 0,
        iva: 23
      })
    }
  }

  const removeItem = (index: number) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index)
    })
  }

  const total = formData.items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice * (1 + item.iva / 100),
    0
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/10 bg-slate-900 p-6">
        <h3 className="text-xl font-semibold text-slate-200">Novo Orçamento</h3>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Obra</label>
              <select
                value={formData.projectId}
                onChange={e => setFormData({ ...formData, projectId: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
              >
                <option value="">Selecione uma obra</option>
                {projects.map(project => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Fornecedor</label>
              <select
                value={formData.contractorId}
                onChange={e => setFormData({ ...formData, contractorId: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
              >
                <option value="">Selecione um fornecedor</option>
                {contractors.map(contractor => (
                  <option key={contractor.id} value={contractor.id}>
                    {contractor.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Status</label>
            <select
              value={formData.status}
              onChange={e => setFormData({ ...formData, status: e.target.value as BudgetStatus })}
              className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              <option value="proposed">Proposto</option>
              <option value="approved">Aprovado</option>
              <option value="paid">Pago</option>
            </select>
          </div>

          <div className="border-t border-white/10 pt-4">
            <h4 className="mb-3 text-lg font-semibold text-slate-200">Itens do Orçamento</h4>

            <div className="space-y-3">
              <div className="grid grid-cols-5 gap-2">
                <input
                  type="text"
                  value={newItem.description}
                  onChange={e => setNewItem({ ...newItem, description: e.target.value })}
                  placeholder="Descrição"
                  className="col-span-2 rounded-lg border border-white/10 bg-slate-800 px-3 py-2 text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
                />
                <input
                  type="number"
                  value={newItem.quantity}
                  onChange={e => setNewItem({ ...newItem, quantity: Number(e.target.value) })}
                  placeholder="Qtd"
                  min="0.01"
                  step="0.01"
                  className="rounded-lg border border-white/10 bg-slate-800 px-3 py-2 text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={newItem.unit}
                  onChange={e => setNewItem({ ...newItem, unit: e.target.value })}
                  placeholder="Unidade"
                  className="rounded-lg border border-white/10 bg-slate-800 px-3 py-2 text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addItem}
                  className="rounded-lg bg-cyan-500 px-3 py-2 text-sm text-white hover:bg-cyan-600"
                >
                  +
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={newItem.unitPrice}
                  onChange={e => setNewItem({ ...newItem, unitPrice: Number(e.target.value) })}
                  placeholder="Preço unitário"
                  min="0"
                  step="0.01"
                  className="rounded-lg border border-white/10 bg-slate-800 px-3 py-2 text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
                />
                <input
                  type="number"
                  value={newItem.iva}
                  onChange={e => setNewItem({ ...newItem, iva: Number(e.target.value) })}
                  placeholder="IVA %"
                  min="0"
                  max="100"
                  className="rounded-lg border border-white/10 bg-slate-800 px-3 py-2 text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            {formData.items.length > 0 && (
              <div className="mt-4 space-y-2">
                {formData.items.map((item, index) => {
                  const itemTotal = item.quantity * item.unitPrice * (1 + item.iva / 100)
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-lg border border-white/10 bg-slate-800 p-3"
                    >
                      <div className="flex-1">
                        <div className="text-sm font-medium text-slate-200">{item.description}</div>
                        <div className="text-xs text-slate-400">
                          {item.quantity} {item.unit} × €{item.unitPrice.toFixed(2)} + {item.iva}% IVA
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-slate-200">
                          €{itemTotal.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="text-red-400 hover:text-red-300"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  )
                })}

                <div className="flex justify-end rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-3">
                  <span className="text-lg font-bold text-cyan-300">
                    Total: €{total.toFixed(2)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-600"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-600"
            >
              Guardar Orçamento
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function TaskModal({
  projects,
  contractors,
  onSave,
  onClose
}: {
  projects: Project[]
  contractors: Contractor[]
  onSave: (task: Task) => Promise<void>
  onClose: () => void
}) {
  const [formData, setFormData] = useState<Omit<Task, 'id'>>({
    projectId: '',
    title: '',
    description: '',
    responsibleId: '',
    startDate: '',
    endDate: '',
    estimatedCost: 0,
    progress: 0,
    status: 'pending'
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave(formData as Task)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-slate-900 p-6">
        <h3 className="text-xl font-semibold text-slate-200">Nova Tarefa</h3>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block text-sm text-slate-300">Título</label>
            <input
              type="text"
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Descrição</label>
            <textarea
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              rows={3}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Obra</label>
              <select
                value={formData.projectId}
                onChange={e => setFormData({ ...formData, projectId: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
              >
                <option value="">Selecione uma obra</option>
                {projects.map(project => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Responsável</label>
              <select
                value={formData.responsibleId}
                onChange={e => setFormData({ ...formData, responsibleId: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
              >
                <option value="">Selecione um responsável</option>
                {contractors.map(contractor => (
                  <option key={contractor.id} value={contractor.id}>
                    {contractor.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Data Início</label>
              <input
                type="date"
                value={formData.startDate}
                onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Data Fim</label>
              <input
                type="date"
                value={formData.endDate}
                onChange={e => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Custo Previsto (€)</label>
              <input
                type="number"
                value={formData.estimatedCost}
                onChange={e => setFormData({ ...formData, estimatedCost: Number(e.target.value) })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Progresso (%)</label>
              <input
                type="number"
                value={formData.progress}
                onChange={e => setFormData({ ...formData, progress: Number(e.target.value) })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
                min="0"
                max="100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Status</label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as TaskStatus })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              >
                <option value="pending">Pendente</option>
                <option value="in_progress">Em Progresso</option>
                <option value="completed">Concluída</option>
                <option value="delayed">Atrasada</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-600"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-600"
            >
              Guardar Tarefa
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function PaymentModal({
  projects,
  contractors,
  budgets,
  onSave,
  onClose
}: {
  projects: Project[]
  contractors: Contractor[]
  budgets: Budget[]
  onSave: (payment: Payment) => Promise<void>
  onClose: () => void
}) {
  const [formData, setFormData] = useState<Omit<Payment, 'id'>>({
    projectId: '',
    contractorId: '',
    budgetId: '',
    milestone: '',
    percentage: 0,
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    notes: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave(formData as Payment)
  }

  const filteredBudgets = budgets.filter(
    b => b.projectId === formData.projectId && b.contractorId === formData.contractorId
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-slate-900 p-6">
        <h3 className="text-xl font-semibold text-slate-200">Novo Pagamento</h3>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Obra</label>
              <select
                value={formData.projectId}
                onChange={e => setFormData({ ...formData, projectId: e.target.value, budgetId: '' })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
              >
                <option value="">Selecione uma obra</option>
                {projects.map(project => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Fornecedor</label>
              <select
                value={formData.contractorId}
                onChange={e => setFormData({ ...formData, contractorId: e.target.value, budgetId: '' })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
              >
                <option value="">Selecione um fornecedor</option>
                {contractors.map(contractor => (
                  <option key={contractor.id} value={contractor.id}>
                    {contractor.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {formData.projectId && formData.contractorId && (
            <div>
              <label className="mb-2 block text-sm text-slate-300">Orçamento (opcional)</label>
              <select
                value={formData.budgetId}
                onChange={e => setFormData({ ...formData, budgetId: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              >
                <option value="">Sem orçamento associado</option>
                {filteredBudgets.map(budget => {
                  const total = budget.items.reduce(
                    (sum, item) => sum + item.quantity * item.unitPrice * (1 + item.iva / 100),
                    0
                  )
                  return (
                    <option key={budget.id} value={budget.id}>
                      Orçamento #{budget.id.slice(0, 8)} - €{total.toFixed(2)}
                    </option>
                  )
                })}
              </select>
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm text-slate-300">Marco / Descrição</label>
            <input
              type="text"
              value={formData.milestone}
              onChange={e => setFormData({ ...formData, milestone: e.target.value })}
              placeholder="Ex: Pagamento inicial, Conclusão fase 1..."
              className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Percentagem (%)</label>
              <input
                type="number"
                value={formData.percentage}
                onChange={e => setFormData({ ...formData, percentage: Number(e.target.value) })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
                min="0"
                max="100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Valor (€)</label>
              <input
                type="number"
                value={formData.amount}
                onChange={e => setFormData({ ...formData, amount: Number(e.target.value) })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Data</label>
              <input
                type="date"
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">Notas (opcional)</label>
            <textarea
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              rows={3}
              placeholder="Observações adicionais sobre o pagamento..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-600"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-600"
            >
              Guardar Pagamento
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
