import React, { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Calculator, ChartLine, TrendingDown, TrendingUp } from 'lucide-react'
import RequireAuth from '@/components/RequireAuth'
import { PlanGate } from '@/components/PlanGate'
import { ToolLayout } from '@/components/ToolLayout'

const EURO = new Intl.NumberFormat('pt-PT', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2,
})

const PCT = new Intl.NumberFormat('pt-PT', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

// Current Euribor rates as of October 2023
const CURRENT_RATES = {
  '1m': 3.927,
  '3m': 3.967,
  '6m': 4.115,
  '12m': 4.160,
} as const

type EuriborTerm = keyof typeof CURRENT_RATES
type ScenarioType = 'optimistic' | 'neutral' | 'pessimistic'

type Scenario = {
  id: ScenarioType
  label: string
  color: string
  description: string
  adjustment: number
}

const SCENARIOS: Scenario[] = [
  {
    id: 'optimistic',
    label: 'Otimista',
    color: 'from-emerald-500/20 to-teal-500/20 text-emerald-100',
    description: 'Descida gradual das taxas com ciclo de cortes do BCE.',
    adjustment: -0.75,
  },
  {
    id: 'neutral',
    label: 'Neutro',
    color: 'from-sky-500/20 to-blue-500/20 text-sky-100',
    description: 'Manutenção dos níveis atuais com ligeiras oscilações.',
    adjustment: 0,
  },
  {
    id: 'pessimistic',
    label: 'Pessimista',
    color: 'from-rose-500/20 to-pink-500/20 text-rose-100',
    description: 'Subida adicional das taxas por pressões inflacionárias.',
    adjustment: 0.5,
  },
]

function calculateMonthlyPayment(principal: number, years: number, annualRate: number) {
  const monthlyRate = annualRate / 100 / 12
  const numberOfPayments = years * 12

  if (monthlyRate === 0) {
    return principal / numberOfPayments
  }

  const monthly =
    (principal * monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments)) /
    (Math.pow(1 + monthlyRate, numberOfPayments) - 1)

  return monthly
}

function calculateTotalInterest(principal: number, years: number, annualRate: number) {
  const monthlyPayment = calculateMonthlyPayment(principal, years, annualRate)
  return monthlyPayment * years * 12 - principal
}

function StatCard({
  icon,
  label,
  value,
  description,
  trend,
}: {
  icon: React.ReactNode
  label: string
  value: string
  description: string
  trend?: { value: number; label: string }
}) {
  return (
    <div className="group flex h-full min-h-[180px] w-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900/90 to-slate-800/50 p-7 shadow-lg backdrop-blur-sm">
      <div>
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/10 text-sky-400 ring-1 ring-sky-500/20">
          {icon}
        </div>
        <div className="space-y-2">
          <div className="text-sm font-medium uppercase tracking-wide text-slate-400">
            {label}
          </div>
          <div className="text-2xl font-semibold tracking-tight text-white">{value}</div>
          <div className="text-sm leading-relaxed text-slate-400">{description}</div>
        </div>
      </div>
      {trend && (
        <div
          className={`mt-5 flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ring-1 ${
            trend.value >= 0
              ? 'bg-rose-500/10 text-rose-200 ring-rose-500/20'
              : 'bg-emerald-500/10 text-emerald-200 ring-emerald-500/20'
          }`}
        >
          {trend.value >= 0 ? (
            <ArrowUpRight size={16} />
          ) : (
            <ArrowDownRight size={16} />
          )}
          <span>{trend.label}</span>
        </div>
      )}
    </div>
  )
}

export default function CenariosTool() {
  const [loanAmount, setLoanAmount] = useState(200000)
  const [term, setTerm] = useState<EuriborTerm>('12m')
  const [years, setYears] = useState(30)
  const [spread, setSpread] = useState(1.5)
  const [scenario, setScenario] = useState<ScenarioType>('neutral')
  
  const currentRate = CURRENT_RATES[term]
  const selectedScenario = SCENARIOS.find((s) => s.id === scenario)!
  const projectedRate = Math.max(0, currentRate + selectedScenario.adjustment)
  const currentMonthly = calculateMonthlyPayment(
    loanAmount,
    years,
    currentRate + spread,
  )
  const projectedMonthly = calculateMonthlyPayment(
    loanAmount,
    years,
    projectedRate + spread,
  )
  const monthlyDiff = projectedMonthly - currentMonthly
  const yearlyDiff = monthlyDiff * 12

  const totalCurrentInterest = calculateTotalInterest(
    loanAmount,
    years,
    currentRate + spread,
  )
  const totalProjectedInterest = calculateTotalInterest(
    loanAmount,
    years,
    projectedRate + spread,
  )
  const totalInterestDiff = totalProjectedInterest - totalCurrentInterest

  const highlightCards = [
    {
      id: 'rate',
      label: `Euribor ${term}`,
      value: PCT.format(currentRate / 100),
      description: 'Taxa atual de referência',
      icon: <ChartLine size={24} />,
      trend: {
        value: selectedScenario.adjustment,
        label: selectedScenario.adjustment >= 0 ? 'Subida projetada' : 'Descida projetada',
      },
    },
    {
      id: 'payment',
      label: 'Prestação atual',
      value: EURO.format(currentMonthly),
      description: `${PCT.format((currentRate + spread) / 100)} taxa total (atual)`,
      icon: <Calculator size={24} />,
    },
    {
      id: 'projection',
      label: 'Prestação projetada', 
      value: EURO.format(projectedMonthly),
      description: `${PCT.format((projectedRate + spread) / 100)} taxa total (${
        selectedScenario.label.toLowerCase()
      })`,
      icon:
        monthlyDiff > 0 ? (
          <TrendingUp size={24} />
        ) : (
          <TrendingDown size={24} />
        ),
    },
  ]

  const breakdownStats = [
    {
      label: 'Variação mensal',
      value: monthlyDiff,
      hint: 'Impacto na prestação',
    },
    {
      label: 'Variação anual',
      value: yearlyDiff,
      hint: 'Impacto no orçamento',
    },
    {
      label: 'Variação total',
      value: totalInterestDiff,
      hint: 'Impacto nos juros totais',
    },
  ]

  return (
    <RequireAuth>
      <PlanGate minPlan="pro">
        <ToolLayout
          title="Cenários de Taxa (Euribor)"
          subtitle="Simula o impacto de diferentes cenários da Euribor na prestação do teu crédito. Compara cenários otimista, neutro e pessimista."
          actions={
            <div className="mx-auto max-w-[1400px] px-4">
              <div className="flex justify-center gap-8">
                <div className="w-[380px]">
                  <StatCard {...highlightCards[0]} />
                </div>
                <div className="w-[380px]">
                  <StatCard {...highlightCards[1]} />
                </div>
                <div className="w-[380px]">
                  <StatCard {...highlightCards[2]} />
                </div>
              </div>
            </div>
          }
        >
          <div className="grid gap-8 xl:grid-cols-[minmax(0,1.5fr),minmax(0,1fr)]">
            <section className="space-y-8 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-lg">
              <header>
                <h2 className="text-lg font-semibold text-white">
                  Parâmetros do empréstimo
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Ajusta os valores do teu crédito habitação para simular
                  diferentes cenários de evolução da Euribor.
                </p>
              </header>

              <div className="grid gap-6 md:grid-cols-2">
                <label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-400">
                  Montante do empréstimo
                  <div className="relative">
                    <input
                      type="number"
                      value={loanAmount || ''}
                      onChange={(e) => {
                        const value = e.target.value === '' ? 0 : Number(e.target.value);
                        setLoanAmount(value);
                      }}
                      onWheel={(e) => e.currentTarget.blur()}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/50 px-3 py-2 pr-14 text-sm text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    />
                    <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-sm text-slate-400">
                      EUR
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Capital em dívida atual ou pretendido.
                  </span>
                </label>

                <label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-400">
                  Prazo do empréstimo
                  <div className="relative">
                    <input
                      type="number"
                      value={years || ''}
                      onChange={(e) => {
                        const value = e.target.value === '' ? 0 : Number(e.target.value);
                        setYears(value);
                      }}
                      onWheel={(e) => e.currentTarget.blur()}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/50 px-3 py-2 pr-14 text-sm text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    />
                    <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-sm text-slate-400">
                      Anos
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Prazo total ou remanescente do empréstimo.
                  </span>
                </label>

                <label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-400">
                  Spread do banco
                  <div className="relative">
                    <input
                      type="number"
                      value={spread || ''}
                      onChange={(e) => {
                        const value = e.target.value === '' ? 0 : Number(e.target.value);
                        setSpread(value);
                      }}
                      onWheel={(e) => e.currentTarget.blur()}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/50 px-3 py-2 pr-14 text-sm text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    />
                    <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-sm text-slate-400">
                      %
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Margem aplicada pelo banco sobre o indexante.
                  </span>
                </label>

                <label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-400">
                  Prazo Euribor
                  <select
                    value={term}
                    onChange={(e) => setTerm(e.target.value as EuriborTerm)}
                    className="rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  >
                    <option value="1m">1 mês</option>
                    <option value="3m">3 meses</option>
                    <option value="6m">6 meses</option>
                    <option value="12m">12 meses</option>
                  </select>
                  <span className="text-[11px] text-slate-500">
                    Período de atualização da taxa Euribor.
                  </span>
                </label>
              </div>

              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-medium text-white">
                    Cenário de evolução
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Escolhe um cenário para simular o impacto na tua prestação.
                  </p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3">
                  {SCENARIOS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setScenario(s.id)}
                      className={`group relative isolate flex min-h-[180px] flex-col justify-between overflow-hidden rounded-2xl border p-5 text-left transition duration-200 ${
                        scenario === s.id
                          ? `border-sky-500/60 bg-gradient-to-br ${s.color} shadow-lg`
                          : 'border-slate-700/80 bg-slate-800/40 text-slate-300 hover:border-slate-600 hover:bg-slate-800/60 hover:text-white'
                      }`}
                    >
                      <div className="relative z-10 flex-1 space-y-3">
                        <h3 className="text-base font-medium leading-snug">{s.label}</h3>
                        <p className="text-sm leading-relaxed text-slate-400 transition-colors group-hover:text-slate-300">
                          {s.description}
                        </p>
                      </div>
                      <div
                        className={`relative z-10 mt-4 border-t border-slate-700/50 pt-4 text-sm font-medium ${
                          scenario === s.id ? 'text-white' : 'text-slate-300'
                        }`}
                      >
                        {s.adjustment >= 0 ? '+' : ''}
                        {PCT.format(s.adjustment / 100)}
                      </div>
                      {scenario === s.id && (
                        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent to-slate-900/40" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <aside className="space-y-6">
              <div className="sticky top-24 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 text-sm text-slate-300 shadow-lg">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      Análise do impacto
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Variação na prestação e custos totais para o cenário{' '}
                      {selectedScenario.label.toLowerCase()}.
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-400">
                      Taxa total projetada
                    </div>
                    <div className="mt-1 text-xl font-semibold text-white">
                      {PCT.format((projectedRate + spread) / 100)}
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-5">
                  {breakdownStats.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-lg border border-slate-800 bg-slate-900/50 p-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-[12px] font-medium text-white">
                            {stat.label}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {stat.hint}
                          </div>
                        </div>
                        <div
                          className={`text-base font-semibold ${
                            stat.value >= 0
                              ? 'text-rose-200'
                              : 'text-emerald-200'
                          }`}
                        >
                          {stat.value >= 0 ? '+' : ''}
                          {EURO.format(stat.value)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/60 p-6 text-sm text-slate-400">
                <h3 className="text-sm font-semibold text-white">
                  Sobre este simulador
                </h3>
                <ul className="mt-3 space-y-1.5 text-xs">
                  <li>• Taxas Euribor atualizadas em outubro de 2023.</li>
                  <li>
                    • Simulação considera prestações constantes de capital e juros.
                  </li>
                  <li>
                    • Os cenários são ilustrativos e não constituem previsões
                    oficiais.
                  </li>
                  <li>
                    • Confirma sempre as condições finais com o teu banco antes
                    de tomar decisões.
                  </li>
                </ul>
              </div>
            </aside>
          </div>

          <section className="mt-10 space-y-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-lg">
            <header>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                Como gerir o risco de taxa de juro?
              </h3>
              <h2 className="mt-1 text-lg font-semibold text-white">
                Estratégias de proteção
              </h2>
            </header>

            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  title: 'Fundo de emergência',
                  description:
                    'Reforça as poupanças para acomodar possíveis subidas na prestação. Ideal: 6-12 meses de despesas fixas.',
                },
                {
                  title: 'Revisão do prazo',
                  description:
                    'Pondera alongar o prazo do empréstimo para reduzir a prestação mensal se necessário.',
                },
                {
                  title: 'Taxa fixa',
                  description:
                    'Avalia a possibilidade de fixar a taxa de juro por um período, eliminando a incerteza.',
                },
              ].map((tip) => (
                <div
                  key={tip.title}
                  className="rounded-xl border border-slate-800 bg-slate-900/50 p-4"
                >
                  <h4 className="text-sm font-medium text-white">
                    {tip.title}
                  </h4>
                  <p className="mt-2 text-xs text-slate-400">
                    {tip.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </ToolLayout>
      </PlanGate>
    </RequireAuth>
  )
}