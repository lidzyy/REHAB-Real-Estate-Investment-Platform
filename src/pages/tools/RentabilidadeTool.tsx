import React from 'react'
import RequireAuth from '@/components/RequireAuth'
import { PlanGate } from '@/components/PlanGate'
import { ToolLayout } from '@/components/ToolLayout'

const formatCurrency = (value: number, digits = 0) =>
  new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(Number.isFinite(value) ? value : 0)

const formatPercent = (value: number, digits = 2) =>
  Number.isFinite(value) ? `${value.toFixed(digits)}%` : '—'

const toNumber = (value: string): number => {
  if (!value) return 0
  const parsed = Number(value.replace(/\s+/g, '').replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : 0
}

export default function RentabilidadeTool() {
  const [purchaseInput, setPurchaseInput] = React.useState('250000')
  const [rentInput, setRentInput] = React.useState('1200')
  const [costsInput, setCostsInput] = React.useState('')
  const [vacancyInput, setVacancyInput] = React.useState('5')
  const [applyTax, setApplyTax] = React.useState(false)
  const [taxRateInput, setTaxRateInput] = React.useState('28')

  const purchase = Math.max(0, toNumber(purchaseInput))
  const monthlyRent = Math.max(0, toNumber(rentInput))
  const grossAnnualRent = monthlyRent * 12
  const vacancyRatePercent = Math.min(60, Math.max(0, toNumber(vacancyInput)))
  const vacancyRate = vacancyRatePercent / 100
  const vacancyLoss = grossAnnualRent * vacancyRate
  const effectiveAnnualRent = grossAnnualRent - vacancyLoss
  const annualCosts = Math.max(0, toNumber(costsInput))
  const taxRatePercent = Math.min(100, Math.max(0, toNumber(taxRateInput)))
  const taxRate = applyTax ? taxRatePercent / 100 : 0
  const taxAmount = applyTax ? effectiveAnnualRent * taxRate : 0

  const totalCosts = annualCosts + taxAmount
  const netIncome = effectiveAnnualRent - totalCosts
  const grossYieldNominal = purchase > 0 ? (grossAnnualRent / purchase) * 100 : 0
  const grossYieldEffective = purchase > 0 ? (effectiveAnnualRent / purchase) * 100 : 0
  const netYield = purchase > 0 ? (netIncome / purchase) * 100 : 0
  const monthlyNet = netIncome / 12
  const paybackGross = grossAnnualRent > 0 ? purchase / grossAnnualRent : null
  const paybackNet = netIncome > 0 ? purchase / netIncome : null
  const breakEvenRent = totalCosts / 12

  const targetNetYield = 0.06 // 6% net
  const rentTargetAnnual = totalCosts + purchase * targetNetYield
  const rentTargetMonthly = rentTargetAnnual / 12
  const rentGap = rentTargetAnnual - effectiveAnnualRent
  const rentGapMonthly = rentGap / 12

  const cashflowSegments = [
    {
      id: 'net',
      label: netIncome >= 0 ? 'Líquido' : 'Défice',
      value: Math.abs(netIncome),
      gradient: netIncome >= 0 ? 'from-emerald-500 to-emerald-400' : 'from-rose-500 to-rose-400',
    },
    { id: 'custos', label: 'Custos operacionais', value: annualCosts, gradient: 'from-sky-500 to-cyan-500' },
    applyTax && taxAmount > 0
      ? { id: 'tax', label: 'Impostos', value: taxAmount, gradient: 'from-amber-500 to-amber-400' }
      : null,
  ].filter(Boolean) as { id: string; label: string; value: number; gradient: string }[]

  const rentSegments = [
    { id: 'efetiva', label: 'Receita efetiva', value: effectiveAnnualRent, gradient: 'from-cyan-500 to-sky-500' },
    vacancyLoss > 0
      ? { id: 'vacancia', label: 'Perdas de vacância', value: vacancyLoss, gradient: 'from-slate-600 to-slate-500' }
      : null,
  ].filter(Boolean) as { id: string; label: string; value: number; gradient: string }[]

  const rentSegmentsTotal = rentSegments.reduce((sum, seg) => sum + Math.max(seg.value, 0), 0)
  const cashflowSegmentsTotal = cashflowSegments.reduce((sum, seg) => sum + Math.max(seg.value, 0), 0)


  const highlights = [
    {
      id: 'grossEff',
      label: 'Yield bruta (efetiva)',
      value: formatPercent(grossYieldEffective),
      hint: `Após vacância: ${formatCurrency(vacancyLoss)} perdidos/ano`,
    },
    {
      id: 'net',
      label: 'Rentabilidade líquida',
      value: formatPercent(netYield),
      hint: applyTax ? 'Inclui custos + impostos' : 'Sem impostos aplicados',
    },
    {
      id: 'cashflow',
      label: 'Cashflow líquido mensal',
      value: formatCurrency(monthlyNet, 0),
      hint:
        netIncome !== 0
          ? `Resultado anual: ${formatCurrency(netIncome)}`
          : 'Revê custos e renda para sair do zero',
    },
  ]

  return (
    <RequireAuth>
      <PlanGate minPlan="starter">
        <ToolLayout
          title="Rentabilidade Bruta"
          subtitle="Calcula o retorno do investimento, compara cenários bruto vs. líquido e prepara insights para investidores ou bancos."
          upgradeHint="No plano Pro ligas financiamento, amortizações, cenários de venda e variação de taxa numa timeline dinâmica."
          actions={highlights.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-4 shadow-[0_14px_40px_rgba(0,0,0,0.18)] backdrop-blur"
            >
              <div className="text-xs uppercase tracking-wide text-white/60">{item.label}</div>
              <div className="mt-2 text-2xl font-semibold text-white">{item.value}</div>
              <div className="mt-1 text-xs text-white/60">{item.hint}</div>
            </div>
          ))}
        >
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr),minmax(0,1fr)]">
            <section className="space-y-6 rounded-3xl border border-white/10 bg-white/[0.03] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.25)]">
              <header>
                <h2 className="text-lg font-semibold text-white">Inputs do investimento</h2>
                <p className="mt-1 text-sm text-white/60">
                  Introduz valores atuais ou planeados. Ajusta custos e impostos para ver o impacto direto na rendibilidade.
                </p>
              </header>

              <div className="grid gap-4 lg:grid-cols-2">
                <Field label="Valor de compra (€)">
                  <input
                    type="number"
                    min={0}
                    value={purchaseInput}
                    onChange={(e) => setPurchaseInput(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-base text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                  />
                </Field>
                <Field label="Renda mensal estimada (€)">
                  <input
                    type="number"
                    min={0}
                    value={rentInput}
                    onChange={(e) => setRentInput(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-base text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                  />
                </Field>
                <Field label="Custos anuais (IMI, manutenção, seguros...)">
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={costsInput}
                    onChange={(e) => setCostsInput(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-base text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                  />
                </Field>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4 text-sm text-white/70 lg:col-span-2">
                  <label className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-3.5 w-3.5 items-center justify-center rounded border border-white/20 bg-slate-900">
                      <input
                        type="checkbox"
                        checked={applyTax}
                        onChange={(e) => setApplyTax(e.target.checked)}
                        className="h-2.5 w-2.5 rounded border-none bg-cyan-500 accent-cyan-500"
                      />
                    </span>
                    <span>
                      <span className="font-medium text-white">Incluir impostos sobre rendimento</span>
                      <span className="mt-1 block text-xs text-white/55">
                        Considera IRS/IRC, adicionais ao IMI ou retenções na fonte.
                      </span>
                    </span>
                  </label>
                  {applyTax && (
                    <div className="mt-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white/70">
                      <span>Taxa efetiva (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={taxRateInput}
                        onChange={(e) => setTaxRateInput(e.target.value)}
                        className="w-20 rounded-lg border border-white/15 bg-slate-900 px-3 py-1 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                      />
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4 text-sm text-white/70 lg:col-span-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-medium text-white">Taxa de vacância estimada</span>
                      <p className="text-xs text-white/55">Percentagem do ano sem receita (ocupação média).</p>
                    </div>
                    <span className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-white">
                      {vacancyRatePercent}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    step={1}
                    value={vacancyRatePercent}
                    onChange={(e) => setVacancyInput(e.target.value)}
                    className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-cyan-500"
                  />
                  <div className="mt-2 flex items-center justify-between text-[11px] text-white/50">
                    <span>0%</span>
                    <span>20%</span>
                    <span>40%</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-100">
                Dica: adiciona despesas periódicas (pinturas, condomínio, seguros) para evitar surpresas no cálculo líquido.
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4 text-sm text-white/70">
                <ul className="grid gap-3 md:grid-cols-3">
                  <li>
                    <div className="text-[11px] uppercase tracking-wide text-white/60">Receita anual potencial</div>
                    <div className="mt-1 text-lg font-semibold text-white">{formatCurrency(grossAnnualRent)}</div>
                    <div className="mt-1 text-xs text-white/55">Renda bruta sem considerar vacância.</div>
                  </li>
                  <li>
                    <div className="text-[11px] uppercase tracking-wide text-white/60">Vacância considerada</div>
                    <div className="mt-1 text-lg font-semibold text-white">
                      {vacancyLoss > 0 ? `- ${formatCurrency(vacancyLoss)}` : `${vacancyRatePercent}%`}
                    </div>
                    <div className="mt-1 text-xs text-white/55">
                      {vacancyLoss > 0
                        ? `${vacancyRatePercent}% de vacância anual (${formatCurrency(vacancyLoss / 12, 0)}/mês).`
                        : 'Define uma taxa realista para ocupação.'}
                    </div>
                  </li>
                  <li>
                    <div className="text-[11px] uppercase tracking-wide text-white/60">Receita efetiva anual</div>
                    <div className="mt-1 text-lg font-semibold text-white">{formatCurrency(effectiveAnnualRent)}</div>
                    <div className="mt-1 text-xs text-white/55">Valor usado nos cálculos líquidos.</div>
                  </li>
                </ul>
              </div>
            </section>

            <aside className="space-y-6">
              <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.25)]">
                <div className="text-xs uppercase tracking-wide text-white/60">Resumo do investimento</div>
                <div className="mt-3 grid gap-4">
                  <div>
                    <div className="text-xs text-white/60">Rentabilidade bruta (efetiva)</div>
                    <div className="text-3xl font-semibold text-white">{formatPercent(grossYieldEffective)}</div>
                    <div className="text-xs text-white/55">
                      Receita após vacância: {formatCurrency(effectiveAnnualRent)}{' '}
                      <span className="ml-1 text-white/35">
                        (nominal {formatPercent(grossYieldNominal)} / {formatCurrency(grossAnnualRent)})
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-white/60">Rentabilidade líquida</div>
                    <div className="text-2xl font-semibold text-white">{formatPercent(netYield)}</div>
                    <div className="text-xs text-white/55">
                      Fluxo líquido anual de {formatCurrency(netIncome)} ({formatCurrency(monthlyNet, 0)}/mês).
                    </div>
                  </div>
                </div>

                <dl className="mt-5 space-y-3 text-sm text-white/75">
                  {vacancyLoss > 0 && (
                    <Row
                      label="Vacância anual"
                      value={`- ${formatCurrency(vacancyLoss)}`}
                      hint={`${vacancyRatePercent}% (${formatCurrency(vacancyLoss / 12, 0)}/mês)`}
                    />
                  )}
                  <Row label="Custos operacionais" value={formatCurrency(annualCosts)} />
                  {applyTax && (
                    <Row
                      label={`Impostos (${formatPercent(taxRate * 100, 1)})`}
                      value={formatCurrency(taxAmount)}
                    />
                  )}
                  <Row
                    label="Payback bruto"
                    value={paybackGross ? `${paybackGross.toFixed(1)} anos` : '—'}
                    hint="Investimento ÷ receita nominal"
                  />
                  <Row
                    label="Payback líquido"
                    value={paybackNet ? `${paybackNet.toFixed(1)} anos` : '—'}
                    hint={netIncome > 0 ? 'Investimento ÷ fluxo líquido anual' : 'Rentabilidade líquida ≤ 0'}
                  />
                  <Row
                    label="Ponto de equilíbrio (renda)"
                    value={formatCurrency(breakEvenRent, 0) + '/mês'}
                    hint="Renda mínima para não ter prejuízo"
                  />
                </dl>

                <div className="mt-6 space-y-4">
                  <StackedBar title="Receita anual" segments={rentSegments} total={rentSegmentsTotal} />
                  <StackedBar title="Distribuição do fluxo" segments={cashflowSegments} total={cashflowSegmentsTotal} />
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/75">
                <h3 className="text-sm font-semibold text-white">Checklist para investidores</h3>
                <ul className="mt-3 space-y-2">
                  <li>• Verifica se o contrato de arrendamento suporta aumentos faseados (indexado à inflação).</li>
                  <li>• Reserva 5-10% da receita para manutenção extraordinária e upgrades energéticos.</li>
                  <li>• Atualiza o cálculo com financiamento (Plano Pro) para ver impacto de spreads.</li>
                  <li>• Prepara cenário pessimista: -10% renda e +15% custos para avaliar resiliência.</li>
                </ul>
              </div>

              <div className="rounded-3xl border border-dashed border-fuchsia-400/40 bg-fuchsia-500/10 p-6 text-sm text-fuchsia-100">
                No plano Pro simulamos hipoteca, amortizações, venda futura e sensibilidade à taxa em segundos. Gera relatórios
                prontos a partilhar com sócios ou banca.
              </div>
            </aside>
          </div>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/75">
              <h3 className="text-sm font-semibold text-white">Objetivo líquido: 6% ao ano</h3>
              <p className="mt-2 text-white/60">
                Para atingir 6% de rentabilidade líquida, seria necessário gerar {formatCurrency(rentTargetAnnual)} / ano (
                {formatCurrency(rentTargetMonthly, 0)}/mês).
              </p>
              <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-white/60">
                {rentGap > 0 ? (
                  <span>
                    Faltam {formatCurrency(rentGapMonthly, 0)}/mês — negocia renda, reduz custos ou otimiza ocupação.
                  </span>
                ) : (
                  <span>
                    Já superas o objetivo em {formatCurrency(Math.abs(rentGapMonthly), 0)}/mês. Avalia amortizações ou reinvestimento.
                  </span>
                )}
              </div>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/75">
              <h3 className="text-sm font-semibold text-white">Próximos passos recomendados</h3>
              <ol className="mt-3 space-y-2">
                <li>1. Partilha este output com a banca para validar o plano de financiamento.</li>
                <li>2. No Pro, liga financiamento + impostos para obter yield real da operação completa.</li>
                <li>3. Atualiza trimestralmente com rendas reais para acompanhar desvios e margens.</li>
              </ol>
            </div>
          </section>
        </ToolLayout>
      </PlanGate>
    </RequireAuth>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-2 text-sm text-white/70">
      <span>{label}</span>
      {children}
    </label>
  )
}

function Row({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <div className="text-xs uppercase tracking-wide text-white/60">{label}</div>
        {hint && <div className="text-[11px] text-white/40">{hint}</div>}
      </div>
      <div className="text-sm font-semibold text-white">{value}</div>
    </div>
  )
}

function StackedBar({
  title,
  segments,
  total,
}: {
  title: string
  segments: { id: string; label: string; value: number; gradient: string }[]
  total: number
}) {
  const safeTotal = total > 0 ? total : 1
  return (
    <div>
      <div className="flex items-center justify-between text-xs text-white/60">
        <span>{title}</span>
        <span className="text-white/40">{formatCurrency(total)}</span>
      </div>
      <div className="mt-2 h-10 overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60">
        <div className="flex h-full">
          {segments.map((seg) => {
            const width = Math.max(6, Math.round((Math.max(seg.value, 0) / safeTotal) * 100))
            return (
              <div
                key={seg.id}
                className={`flex items-center justify-center bg-gradient-to-r ${seg.gradient}`}
                style={{ width: `${Math.min(width, 100)}%` }}
              >
                {seg.value > 0 && width >= 18 && (
                  <span className="px-3 text-[11px] font-semibold text-white">
                    {seg.label}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
