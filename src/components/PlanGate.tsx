import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/components/AuthProvider'
import type { PackId } from '@/lib/auth'
import { labelPlan } from '@/pages/Account'

const PLAN_ORDER: PackId[] = ['starter', 'pro', 'agencias']
const PLAN_WEIGHT: Record<PackId, number> = {
  starter: 0,
  pro: 1,
  agencias: 2,
}

const DEFAULT_REDIRECT = '/planos'

function normalize(plan: PackId | undefined | null): PackId {
  if (!plan) return 'starter'
  return PLAN_ORDER.includes(plan) ? plan : 'starter'
}

function hasPlanOrAbove(actual: PackId, required: PackId) {
  return PLAN_WEIGHT[normalize(actual)] >= PLAN_WEIGHT[normalize(required)]
}

type PlanGateProps = {
  minPlan?: PackId
  children: React.ReactNode
  redirectTo?: string
}

export function PlanGate({ minPlan = 'starter', redirectTo = DEFAULT_REDIRECT, children }: PlanGateProps) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">
        A validar permissões…
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  const userPlan = normalize((user.subscription?.planId ?? 'starter') as PackId)

  if (!hasPlanOrAbove(userPlan, minPlan)) {
    if (normalize(minPlan) === 'agencias') {
      return (
        <div className="min-h-screen bg-slate-950 px-5 py-20 text-slate-100">
          <div className="mx-auto max-w-xl rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center">
            <div className="text-sm uppercase tracking-wide text-white/60">Plano Agências</div>
            <h1 className="mt-3 text-2xl font-semibold text-white">Brevemente disponível.</h1>
            <p className="mt-3 text-sm text-white/70">
              Estamos a finalizar o plano Agências com white-label completo, dashboards multi-equipa e integrações avançadas.
              Avisa-nos através do chat de suporte ou email para receberes prioridade quando abrirmos o acesso.
            </p>
            <span className="mt-6 inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.03] px-5 py-2 text-sm font-medium text-white/55">
              Em preparação
            </span>
          </div>
        </div>
      )
    }
    return (
      <div className="min-h-screen bg-slate-950 px-5 py-20 text-slate-100">
        <div className="mx-auto max-w-xl rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center">
          <div className="text-sm uppercase tracking-wide text-white/60">Acesso restrito</div>
          <h1 className="mt-3 text-2xl font-semibold text-white">Esta ferramenta não está incluída no teu plano atual.</h1>
          <p className="mt-3 text-sm text-white/70">
            Atual plano: <strong className="text-white">{labelPlan(userPlan)}</strong>. Faz upgrade para desbloquear esta área ou fala
            connosco para colocar a equipa a par.
          </p>
          <a
            href={redirectTo}
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-5 py-2 text-sm font-medium text-white shadow-lg shadow-cyan-500/30 transition hover:-translate-y-0.5"
          >
            Ver planos e upgrades →
          </a>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
