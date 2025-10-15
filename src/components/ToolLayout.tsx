import React from 'react'
import { useAuth } from '@/components/AuthProvider'
import type { PackId } from '@/lib/auth'
import { labelPlan } from '@/pages/Account'

function normalizePlan(plan?: PackId | null): PackId {
  if (!plan) return 'starter'
  return ['starter', 'pro', 'agencias'].includes(plan) ? plan : 'starter'
}

type ToolLayoutProps = {
  title: string
  subtitle?: string
  upgradeHint?: string
  children: React.ReactNode
  actions?: React.ReactNode
}

export function ToolLayout({ title, subtitle, upgradeHint, actions, children }: ToolLayoutProps) {
  const { user } = useAuth()
  const planId = normalizePlan(user?.subscription?.planId as PackId | undefined)
  const currentPlanLabel = labelPlan(planId)

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-950 text-slate-100">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-32 h-[26rem] w-[26rem] rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="absolute top-1/3 -right-40 h-[30rem] w-[30rem] rounded-full bg-fuchsia-500/10 blur-[140px]" />
        <div className="absolute bottom-[-18rem] left-1/2 h-[28rem] w-[32rem] -translate-x-1/2 rounded-full bg-indigo-500/10 blur-[150px]" />
      </div>

      <header className="relative border-b border-white/10 bg-slate-950/70 backdrop-blur">
        <div className="container-xl px-5 py-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-white/60">
                <a
                  href="/"
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-white/70 transition hover:border-white/25 hover:text-white"
                >
                  <span>←</span>
                  <span>Área do cliente</span>
                </a>
                <span className="hidden sm:inline text-white/40">/</span>
                <span className="hidden sm:inline text-white/60">Ferramentas operacionais</span>
              </div>
              <h1 className="mt-3 text-3xl font-semibold text-white md:text-4xl">{title}</h1>
              {subtitle && <p className="mt-2 max-w-2xl text-sm text-white/70 md:text-base">{subtitle}</p>}
            </div>

            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-end">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white/70">
                Plano atual: <span className="text-white">{currentPlanLabel}</span>
              </span>
            </div>
          </div>
          {actions && <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{actions}</div>}
        </div>
      </header>

      <main className="relative pb-16">
        <div className="container-xl px-5 pt-8">
          <div className="flex flex-col gap-6">{children}</div>
          {upgradeHint && (
            <div className="mt-8 rounded-3xl border border-dashed border-fuchsia-400/40 bg-fuchsia-500/10 px-6 py-5 text-sm text-fuchsia-100 shadow-[0_12px_40px_rgba(189,51,164,0.15)]">
              {upgradeHint}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
