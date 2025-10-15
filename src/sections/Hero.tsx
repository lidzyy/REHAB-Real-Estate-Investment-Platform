// src/sections/Hero.tsx
import React, { useMemo, useState } from 'react'

type Pack = 'starter' | 'pro' | 'agencias'

export default function Hero() {
  const [pack, setPack] = useState<Pack>('starter')

  const bullets = useMemo(() => {
    const base = {
      starter: [
        'IMT + Imposto do Selo com reduções ARU e municipais.',
        'Rentabilidade bruta/líquida com vacância, impostos e cashflow.',
        'Simulador LTV com margens até 80% e matriz de risco.',
      ],
      pro: [
        'Mercado por distrito com 18 regiões, histórico e exportação CSV/Excel.',
        'Modelos de yield, ocupação e stress-test assistidos por IA.',
        'Dashboards e relatórios prontos para investidores e banca.',
      ],
      agencias: [
        'Tudo do Pro + partilha com clientes e dashboards multi-equipa.',
        'Relatórios com a tua marca, permissões e auditoria de alterações.',
        'Integrações CRM/API, seats adicionais e apoio dedicado.',
      ],
    }
    return base[pack]
  }, [pack])

  return (
    <section className="relative overflow-hidden pt-12 pb-20 md:pt-14 md:pb-24">
      {/* fundo suave */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-48 -left-40 h-[28rem] w-[28rem] rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="absolute -bottom-56 -right-40 h-[34rem] w-[34rem] rounded-full bg-fuchsia-500/20 blur-3xl" />
      </div>

      <div className="container-xl">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          {/* Conteúdo */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-900/60 px-3 py-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-[11px] font-medium text-slate-300">Simuladores oficiais · dados PT em tempo real</span>
            </div>

            <h1 className="mt-3 text-4xl md:text-5xl font-extrabold tracking-tight text-slate-100">
              REHAB —{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent">
                ferramentas operacionais para IMT, LTV, rentabilidade e mercado
              </span>{' '}
              focadas no imobiliário português.
            </h1>

            <p className="mt-3 max-w-2xl text-lg text-slate-400">
              Dados reais, regras oficiais e modelos de Machine Learning reunidos num cockpit.
              Simula impostos, risco de crédito, rentabilidade e benchmarks de mercado com poucos inputs.
            </p>

            {/* Segmented control: Packs */}
            <div className="mt-5 max-w-xl">
              <PackSwitch value={pack} onChange={setPack} />
            </div>

            {/* Bullets de valor por pack */}
            <div className="mt-5 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
              {bullets.map((t) => (
                <div key={t} className="flex items-start gap-3 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2">
                  <span className="mt-1 inline-block h-2.5 w-2.5 rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-400" />
                  <span className="text-sm text-slate-200">{t}</span>
                </div>
              ))}
            </div>

            {/* CTAs + packs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#ferramentas"
                className="rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.25)] hover:opacity-95 transition"
              >
                Ver ferramentas
              </a>
              <a
                href="/planos"
                className="rounded-xl border border-white/10 bg-slate-900/70 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/5 transition"
              >
                Ver planos
              </a>
              <span className="ml-1 text-xs text-slate-500">
                Packs: <span className="text-slate-300 font-semibold">Starter</span>, <span className="text-slate-300 font-semibold">Pro</span> e <span className="text-slate-300 font-semibold">Agências</span>
              </span>
            </div>
          </div>

          {/* Visual direita — pipeline */}
          <div className="relative">
            <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.35)] backdrop-blur">
              <div className="mb-4 flex items-center justify-between">
                <div className="text-sm font-semibold text-slate-200">Como a REHAB trabalha</div>
                <div className="text-[11px] text-slate-400">Dados → Regras → ML → Ação</div>
              </div>

              <ol className="space-y-4">
                <li><CardStep title="Ingestão de dados reais" badge="DADOS" desc="€/m² por distrito, renda, histórico, fiscalidade." tone="cyan" /><StepConnector /></li>
                <li><CardStep title="Regras oficiais" badge="REGRAS" desc="IMT, Imposto do Selo (0,8%), isenções e escalões." tone="indigo" /><StepConnector /></li>
                <li><CardStep title="Modelos de ML" badge="IA" desc="Yield esperada, ocupação, risco e tendência." tone="fuchsia" /><StepConnector /></li>
                <li><CardStep title="Ação operacional" badge="AÇÃO" desc="Comparar crédito, gerar relatório, partilhar com cliente." tone="emerald" /></li>
              </ol>

              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <MiniStat label="Tempo médio de análise" value="-30%" hint="vs. manual" />
                <MiniStat label="Precisão estimativa" value="+12% M/M" hint="melhoria contínua" />
                <MiniStat label="Exportações" value="PDF/Excel" hint="no Pro/Agências" />
              </div>
            </div>

            <div className="pointer-events-none absolute -inset-4 -z-10 rounded-[2rem] bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.12),transparent_60%)]" />
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- Subcomponentes ---------- */

function PackSwitch({
  value,
  onChange,
}: {
  value: Pack
  onChange: (p: Pack) => void
}) {
  const items: { id: Pack; label: string }[] = [
    { id: 'starter', label: 'Starter' },
    { id: 'pro', label: 'Pro' },
    { id: 'agencias', label: 'Agências' },
  ]
  const idx = items.findIndex((i) => i.id === value)

  return (
    <div
      className="relative rounded-full border border-white/10 bg-slate-900/60 p-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]"
      role="tablist"
      aria-label="Selecionar pack"
    >
      {/* slider */}
      <div
        className="pointer-events-none absolute top-1 bottom-1 left-1 w-1/3 rounded-full bg-gradient-to-r from-cyan-500 to-fuchsia-500 shadow-[0_8px_30px_rgba(0,0,0,0.35)] transition-transform"
        style={{ transform: `translateX(${idx * 100}%)` }}
        aria-hidden="true"
      />
      {/* opções */}
      <div className="relative grid grid-cols-3">
        {items.map((it) => {
          const active = it.id === value
          return (
            <button
              key={it.id}
              role="tab"
              aria-selected={active}
              className={`z-10 h-11 rounded-full text-sm font-medium transition-colors ${
                active ? 'text-white' : 'text-slate-300 hover:text-slate-200'
              }`}
              onClick={() => onChange(it.id)}
            >
              {it.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function CardStep({
  title,
  desc,
  badge,
  tone,
}: {
  title: string
  desc: string
  badge: 'DADOS' | 'REGRAS' | 'IA' | 'AÇÃO'
  tone: 'cyan' | 'indigo' | 'fuchsia' | 'emerald'
}) {
  const toneMap: Record<typeof tone, string> = {
    cyan: 'from-cyan-500/15 to-cyan-500/5 border-cyan-400/30',
    indigo: 'from-indigo-500/15 to-indigo-500/5 border-indigo-400/30',
    fuchsia: 'from-fuchsia-500/15 to-fuchsia-500/5 border-fuchsia-400/30',
    emerald: 'from-emerald-500/15 to-emerald-500/5 border-emerald-400/30',
  } as any

  return (
    <div className={`float-soft rounded-2xl border bg-gradient-to-br ${toneMap[tone]} px-4 py-3`}>
      <div className="mb-1 flex items-center justify-between">
        <div className="text-sm font-semibold text-slate-100">{title}</div>
        <span className="pulse-soft rounded-full border border-white/10 bg-slate-900/60 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
          {badge}
        </span>
      </div>
      <div className="text-sm text-slate-300">{desc}</div>
    </div>
  )
}

function StepConnector() {
  return <div className="mx-6 my-3 h-6 rounded-full bg-[linear-gradient(90deg,rgba(56,189,248,0.3),rgba(217,70,239,0.3))]" />
}

function MiniStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div>
      <div className="text-sm font-extrabold bg-gradient-to-r from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent">{value}</div>
      {hint && <div className="text-[10px] text-slate-500">{hint}</div>}
    </div>
  )
}
