import React from 'react'
import RequireAuth from '@/components/RequireAuth'
import { PlanGate } from '@/components/PlanGate'
import { ToolLayout } from '@/components/ToolLayout'

type Mode = 'percent' | 'amount'

const toNumber = (value: string): number => {
  if (!value) return 0
  const sanitized = value.replace(/\s+/g, '').replace(',', '.')
  const parsed = Number(sanitized)
  return Number.isFinite(parsed) ? parsed : 0
}

const formatPercent = (value: number, fraction = 2) => `${value.toFixed(fraction)}%`

const formatCurrency = (value: number, fraction = 0) =>
  new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: fraction,
    minimumFractionDigits: fraction,
  }).format(Number.isFinite(value) ? value : 0)

type RiskTone = 'idle' | 'ok' | 'mid' | 'high'

function riskBadge(ltv: number): { tone: RiskTone; label: string; description: string } {
  if (!Number.isFinite(ltv) || ltv <= 0) {
    return {
      tone: 'idle',
      label: 'Atualiza os inputs para calcular o LTV.',
      description: 'Define o valor do imóvel, entrada e empréstimo para obteres o enquadramento.',
    }
  }
  if (ltv > 90) {
    return {
      tone: 'high',
      label: 'Acima de 90% — condições mais restritas.',
      description: 'Spread mais elevado, seguro de vida obrigatório e necessidade de garantias adicionais.',
    }
  }
  if (ltv > 80) {
    return {
      tone: 'mid',
      label: 'Entre 80% e 90% — atenção ao pricing.',
      description: 'Alguns bancos cobram agravamento de spread ou exigem amortização antecipada programada.',
    }
  }
  return {
    tone: 'ok',
    label: '≤ 80% — enquadramento tradicional.',
    description: 'Maior leque de bancos e spreads competitivos. Mantém margem para renegociações futuras.',
  }
}

export default function LtvTool() {
  const [propertyInput, setPropertyInput] = React.useState('300000')
  const [mode, setMode] = React.useState<Mode>('percent')
  const [downInput, setDownInput] = React.useState('10')
  const [loanInput, setLoanInput] = React.useState('270000')
  const [loanTouched, setLoanTouched] = React.useState(false)

  const propertyValue = Math.max(0, toNumber(propertyInput))
  const downOption = Math.max(0, toNumber(downInput))

  const downPaymentValueRaw = mode === 'percent' ? propertyValue * (downOption / 100) : downOption
  const downPaymentValue = Number.isFinite(downPaymentValueRaw) ? Math.max(downPaymentValueRaw, 0) : 0

  React.useEffect(() => {
    if (!loanTouched) {
      const derived = propertyValue - downPaymentValue
      const next = Number.isFinite(derived) && derived > 0 ? Math.round(derived) : 0
      setLoanInput(next > 0 ? String(next) : '0')
    }
  }, [loanTouched, propertyValue, downPaymentValue])

  const loanValue = Math.max(0, toNumber(loanInput))
  const ltv = propertyValue > 0 ? (loanValue / propertyValue) * 100 : 0
  const badge = riskBadge(ltv)

  const downPercent = propertyValue > 0 ? Math.max(0, (downPaymentValue / propertyValue) * 100) : 0
  const bufferTo80 = propertyValue > 0 ? propertyValue * 0.8 - loanValue : 0
  const bufferTo90 = propertyValue > 0 ? propertyValue * 0.9 - loanValue : 0
  const minDownFor80 = propertyValue * 0.2

  const highlights = [
    {
      id: 'ltv',
      label: 'LTV atual',
      value: Number.isFinite(ltv) ? formatPercent(Math.max(ltv, 0)) : '—',
      hint: badge.label,
    },
    {
      id: 'entry',
      label: 'Entrada total',
      value: formatCurrency(downPaymentValue),
      hint: `${formatPercent(downPercent)} do valor do imóvel`,
    },
    {
      id: 'buffer',
      label: 'Margem até 80%',
      value:
        bufferTo80 >= 0
          ? formatCurrency(bufferTo80)
          : `-${formatCurrency(Math.abs(bufferTo80))}`,
      hint: bufferTo80 >= 0 ? 'Espaço confortável' : 'Precisas reduzir capital em dívida',
    },
  ]

  const debtShare = propertyValue > 0 ? Math.min(100, Math.max(0, (loanValue / propertyValue) * 100)) : 0
  const equityShare = propertyValue > 0 ? Math.min(100, Math.max(0, downPercent)) : 0
  const otherShare = Math.max(0, 100 - debtShare - equityShare)
  const chartSegments = [
    { id: 'equity', label: 'Entrada', value: equityShare, color: 'from-emerald-500/70 to-emerald-400/60', chipColor: 'bg-emerald-400', textColor: 'text-emerald-50' },
    { id: 'debt', label: 'Financiamento', value: debtShare, color: 'from-cyan-500/70 to-cyan-400/60', chipColor: 'bg-cyan-400', textColor: 'text-cyan-50' },
    { id: 'gap', label: 'Margem livre', value: otherShare, color: 'from-white/20 to-white/10', chipColor: 'bg-white/60', textColor: 'text-white/70' },
  ].filter((seg) => seg.value > 0.4)

  const baseRiskCurve: Array<{ x: number; y: number }> = [
    { x: 0, y: 0.08 },
    { x: 40, y: 0.22 },
    { x: 60, y: 0.45 },
    { x: 80, y: 0.68 },
    { x: 90, y: 0.83 },
    { x: 100, y: 0.92 },
    { x: 115, y: 1.02 },
    { x: 130, y: 1.1 },
  ]

  const chartWidth = 200
  const chartHeight = 150
  const chartPadX = 22
  const chartPadY = 22
  const usableWidth = chartWidth - chartPadX * 2
  const usableHeight = chartHeight - chartPadY * 2
  const riskMaxX = Math.max(100, baseRiskCurve[baseRiskCurve.length - 1]?.x ?? 100)

  const riskPoints = baseRiskCurve.map((p) => {
    const x = Number((chartPadX + (p.x / riskMaxX) * usableWidth).toFixed(2))
    const y = Number((chartPadY + (1 - p.y) * usableHeight).toFixed(2))
    return { x, y }
  })

  const riskLinePath = riskPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const riskAreaPath = `${riskLinePath} L ${riskPoints[riskPoints.length - 1].x} ${chartPadY + usableHeight} L ${riskPoints[0].x} ${
    chartPadY + usableHeight
  } Z`

  function riskAt(x: number) {
    if (!Number.isFinite(x)) return null
    const clamped = Math.max(baseRiskCurve[0].x, Math.min(x, baseRiskCurve[baseRiskCurve.length - 1].x))
    for (let i = 0; i < baseRiskCurve.length - 1; i++) {
      const curr = baseRiskCurve[i]
      const next = baseRiskCurve[i + 1]
      if (clamped >= curr.x && clamped <= next.x) {
        const ratio = (clamped - curr.x) / (next.x - curr.x)
        return curr.y + ratio * (next.y - curr.y)
      }
    }
    return baseRiskCurve[baseRiskCurve.length - 1].y
  }

  const gaugeTicks = Array.from({ length: Math.floor(riskMaxX / 10) + 1 }, (_, i) => i * 10)
  const pointerPosition = Number.isFinite(ltv) ? Math.max(0, Math.min(riskMaxX, ltv)) : null
  const pointerRisk = pointerPosition != null ? riskAt(pointerPosition) : null
  const pointerXCoord =
    pointerPosition != null ? Number((chartPadX + (Math.min(pointerPosition, riskMaxX) / riskMaxX) * usableWidth).toFixed(2)) : null
  const pointerYCoord =
    pointerRisk != null
      ? Number(
          Math.min(chartPadY + usableHeight, Math.max(chartPadY, chartPadY + (1 - pointerRisk) * usableHeight)).toFixed(2)
        )
      : null
  const pointerRiskPct = pointerRisk != null ? pointerRisk * 100 : null
  const zone80Start = chartPadX + (80 / riskMaxX) * usableWidth
  const zone90Start = chartPadX + (90 / riskMaxX) * usableWidth
  const zoneEnd = chartPadX + usableWidth
  const riskYAxisMarkers = [0.25, 0.5, 0.75, 1]

  return (
    <RequireAuth>
      <PlanGate minPlan="starter">
        <ToolLayout
          title="Simulador LTV"
          subtitle="Compara entrada, financiamento e risco de crédito num formato legível para banco ou investidor."
          upgradeHint="No plano Pro podes projetar cenários com Euribor variável, amortizações extraordinárias e alertas de risco de crédito."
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
                <h2 className="text-lg font-semibold text-white">Inputs de financiamento</h2>
                <p className="mt-1 text-sm text-white/60">
                  Ajusta os valores para entender como a entrada inicial impacta o LTV e que margem tens face aos limites
                  bancários tradicionais.
                </p>
              </header>

              <div className="grid gap-4 lg:grid-cols-2">
                <Field label="Valor do imóvel (€)">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    value={propertyInput}
                    onChange={(e) => {
                      setPropertyInput(e.target.value)
                      if (!loanTouched) {
                        setLoanTouched(false)
                      }
                    }}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-base text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                  />
                </Field>
                <Field label="Entrada inicial — formato">
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as Mode)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-base text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                  >
                    <option value="percent">Percentagem (%)</option>
                    <option value="amount">Valor (€)</option>
                  </select>
                </Field>
                <Field label={mode === 'percent' ? 'Entrada inicial (%)' : 'Entrada inicial (€)'}>
                  <input
                    type="number"
                    min={0}
                    value={downInput}
                    onChange={(e) => {
                      setDownInput(e.target.value)
                      setLoanTouched(false)
                    }}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-base text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                  />
                </Field>
                <Field label="Valor financiado (€)">
                  <input
                    type="number"
                    min={0}
                    value={loanInput}
                    onChange={(e) => {
                      setLoanInput(e.target.value)
                      setLoanTouched(true)
                    }}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-base text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                  />
                </Field>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-xs text-white/60">
                Sugestão: num processo bancário, envia esta simulação com documentação de rendimentos e explica como pretendes
                gerir garantias adicionais (p.ex. avalista ou reforço de entrada).
              </div>

              <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-950/80 via-slate-900/70 to-slate-950/80 p-5 shadow-[0_32px_80px_rgba(10,20,38,0.4)]">
                <div className="flex flex-wrap items-center gap-2">
                  {chartSegments.length ? (
                    chartSegments.map((segment) => (
                      <span
                        key={`chip-${segment.id}`}
                        className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-white/70"
                      >
                        <span className={`h-2.5 w-2.5 rounded-full ${segment.chipColor}`} />
                        <span className="uppercase tracking-wide text-white/60">{segment.label}</span>
                        <strong className="font-semibold text-white">{formatPercent(segment.value, 1)}</strong>
                      </span>
                    ))
                  ) : (
                    <span className="rounded-full border border-dashed border-white/15 px-3 py-1.5 text-[11px] text-white/50">
                      Preenche os inputs para visualizar a distribuição.
                    </span>
                  )}
                </div>

                <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr),220px]">
                  <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/70 p-6">
                    <div
                    className="pointer-events-none absolute inset-0 opacity-35"
                    style={{
                      backgroundImage:
                        'linear-gradient(90deg, rgba(148, 163, 184, 0.15) 0, rgba(148, 163, 184, 0.15) 1px, transparent 1px, transparent 6%), linear-gradient(0deg, rgba(148, 163, 184, 0.08) 0, transparent 40%)',
                      backgroundSize: '6% 100%, 100% 18%'
                    }}
                  />
                  <div
                    className="pointer-events-none absolute -inset-12 opacity-20 blur-3xl"
                    style={{
                      backgroundImage:
                        'radial-gradient(circle at 25% 15%, rgba(56, 189, 248, 0.5), transparent 55%), radial-gradient(circle at 75% 35%, rgba(236, 72, 153, 0.45), transparent 60%)'
                    }}
                  />

                  <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="relative block h-72 w-full text-white">
                    <defs>
                      <linearGradient id="ltvRiskArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#EC4899" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.08" />
                      </linearGradient>
                      <linearGradient id="ltvRiskLine" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#EC4899" stopOpacity="0.95" />
                        <stop offset="70%" stopColor="#F97316" stopOpacity="0.9" />
                        <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.9" />
                      </linearGradient>
                    </defs>

                      <rect
                        x={zone80Start}
                        y={chartPadY}
                        width={Math.max(zone90Start - zone80Start, 0)}
                        height={usableHeight}
                        fill="rgba(250, 204, 21, 0.08)"
                      />
                      <rect
                        x={zone90Start}
                        y={chartPadY}
                        width={Math.max(zoneEnd - zone90Start, 0)}
                        height={usableHeight}
                        fill="rgba(248, 113, 113, 0.08)"
                      />

                    {[20, 40, 60, 80].map((y) => (
                      <line
                        key={`h-grid-${y}`}
                        x1={chartPadX}
                        x2={chartWidth - chartPadX}
                        y1={chartPadY + (y / 100) * usableHeight}
                        y2={chartPadY + (y / 100) * usableHeight}
                        stroke="rgba(148,163,184,0.12)"
                        strokeWidth="0.4"
                      />
                    ))}

                    {gaugeTicks.map((tick) => (
                      <line
                        key={`v-grid-${tick}`}
                        x1={chartPadX + (Math.min(tick, riskMaxX) / riskMaxX) * usableWidth}
                        x2={chartPadX + (Math.min(tick, riskMaxX) / riskMaxX) * usableWidth}
                        y1={chartPadY}
                        y2={chartPadY + usableHeight}
                        stroke={tick === 80 || tick === 90 ? 'transparent' : 'rgba(148,163,184,0.1)'}
                        strokeWidth={tick % 20 === 0 ? 0.6 : 0.3}
                        strokeDasharray={tick % 20 === 0 ? '3 4' : '1.5 3'}
                      />
                    ))}

                    {riskYAxisMarkers.map((marker) => {
                      const y = chartPadY + (1 - marker) * usableHeight
                      return (
                        <text
                          key={`y-label-${marker}`}
                          x={chartPadX - 10}
                          y={y + 2}
                          textAnchor="end"
                          fontSize="5"
                          fill="rgba(226,232,240,0.55)"
                        >
                          {Math.round(marker * 100)}%
                        </text>
                      )
                    })}

                    {gaugeTicks
                      .filter((tick) => tick % 20 === 0)
                      .map((tick) => {
                        const x = chartPadX + (Math.min(tick, riskMaxX) / riskMaxX) * usableWidth
                        return (
                          <text
                            key={`x-label-${tick}`}
                            x={x}
                            y={chartPadY + usableHeight + 12}
                            textAnchor="middle"
                            fontSize="5"
                            fill="rgba(226,232,240,0.55)"
                          >
                            {tick}%
                          </text>
                        )
                      })}

                    {[80, 90].map((threshold) => (
                      <g key={`threshold-${threshold}`}>
                        <line
                          x1={chartPadX + (threshold / riskMaxX) * usableWidth}
                          x2={chartPadX + (threshold / riskMaxX) * usableWidth}
                          y1={chartPadY}
                          y2={chartPadY + usableHeight}
                          stroke={threshold === 80 ? 'rgba(250, 204, 21, 0.7)' : 'rgba(248, 113, 113, 0.75)'}
                          strokeWidth="0.8"
                          strokeDasharray="3 2"
                        />
                        <text
                          x={chartPadX + (threshold / riskMaxX) * usableWidth}
                          y={chartPadY - 4}
                          textAnchor="middle"
                          fontSize="5"
                          fill="rgba(248,250,252,0.65)"
                        >
                          {threshold}%
                        </text>
                      </g>
                    ))}

                    <path d={riskAreaPath} fill="url(#ltvRiskArea)" stroke="none" />
                    <path
                      d={riskLinePath}
                      fill="none"
                      stroke="url(#ltvRiskLine)"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                        strokeLinejoin="round"
                      />

                    {pointerXCoord != null && pointerYCoord != null && (
                      <>
                        <line
                          x1={pointerXCoord}
                          x2={pointerXCoord}
                          y1={pointerYCoord}
                          y2={chartPadY + usableHeight}
                          stroke="rgba(244,114,182,0.75)"
                          strokeDasharray="1.5 2"
                          strokeWidth="0.9"
                        />
                        <circle cx={pointerXCoord} cy={pointerYCoord} r="2.8" fill="#F472B6" />
                        <circle cx={pointerXCoord} cy={pointerYCoord} r="5" stroke="#F472B6" strokeOpacity="0.45" fill="none" />
                      </>
                    )}
                  </svg>
                </div>

                <aside className="flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.06] px-5 py-6">
                  <div>
                    <div className="text-xs uppercase tracking-wide text-white/60">Estado do LTV</div>
                    <div className="mt-2 text-3xl font-semibold text-white">
                      {Number.isFinite(ltv) ? formatPercent(Math.max(ltv, 0)) : '—'}
                    </div>
                    <div className="mt-1 text-sm text-white/70">{badge.label}</div>
                    <p className="mt-2 text-xs text-white/55">{badge.description}</p>
                    {pointerRiskPct != null && (
                      <div className="mt-3 mb-4 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-[11px] text-white/60">
                        Intensidade de risco: <strong className="text-white">{formatPercent(pointerRiskPct, 1)}</strong>
                      </div>
                    )}
                  </div>
                  <div className="space-y-4 text-xs text-white/60">
                    <div className="flex items-center justify-between">
                      <span>Margem até 80%</span>
                      <span className={bufferTo80 >= 0 ? 'text-emerald-200' : 'text-rose-200'}>
                        {bufferTo80 >= 0 ? formatCurrency(bufferTo80) : `- ${formatCurrency(Math.abs(bufferTo80))}`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Margem até 90%</span>
                      <span className={bufferTo90 >= 0 ? 'text-emerald-200' : 'text-amber-200'}>
                        {bufferTo90 >= 0 ? formatCurrency(bufferTo90) : `- ${formatCurrency(Math.abs(bufferTo90))}`}
                      </span>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-white/55">
                      Mantém amortizações planeadas se estiveres acima de 90% para regressar rapidamente à faixa segura.
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          </section>

            <aside className="space-y-6">
              <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-sm text-white/75">
                <h3 className="text-sm font-semibold text-white">Como ler o gráfico</h3>
                <p className="mt-2 text-white/60">
                  A faixa dourada marca a zona entre 80% e 90% de LTV; o setor em vermelho sinaliza níveis críticos que exigem plano
                  imediato de amortização.
                </p>
                <ul className="mt-3 space-y-2 text-[11px] text-white/55">
                  <li>• A curva mostra como o risco acelera quando te aproximas dos limites de financiamento.</li>
                  <li>• O ponto luminoso segue o teu LTV atual — confere com as margens apresentadas ao lado do gráfico.</li>
                  <li>• Se entras na zona vermelha, agenda amortizações extraordinárias ou reforço de capital próprio.</li>
                </ul>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/75">
                <h3 className="text-sm font-semibold text-white">Checklist para submissão ao banco</h3>
                <ul className="mt-3 space-y-2">
                  <li>• Demonstrar capacidade de poupança: extratos com saldo equivalente a 3x prestação.</li>
                  <li>• Simular prestações com taxa de esforço ≤ 35% (usa cenários no Pro com Euribor +2%).</li>
                  <li>• Preparar plano B caso spreads subam: amortização extraordinária ou reforço de entrada.</li>
                  <li>• Se for investimento, junta projeção de rentabilidade e contrato de arrendamento esperado.</li>
                </ul>
              </div>

              <div className="rounded-3xl border border-dashed border-cyan-400/40 bg-cyan-500/10 p-6 text-sm text-cyan-100">
                Queres testar amortizações trimestrais, stress de Euribor +200 bps ou uma venda futura? O plano Pro gera
                cenários lado a lado e guarda histórico para partilhar com o banco ou investidores.
              </div>
            </aside>
          </div>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/75">
              <h3 className="text-sm font-semibold text-white">Como os bancos olham para o LTV</h3>
              <ul className="mt-3 space-y-2">
                <li>• ≤ 80%: condições standard, spreads competitivos e aprovação rápida.</li>
                <li>• 80-90%: necessidade de justificar poupança futura e reforço de seguros.</li>
                <li>• &gt; 90%: reservado a programas específicos (jovens, protocolos) e depende da habitação permanente.</li>
                <li>• &gt; 100%: só com garantias extra (hipoteca secundária, penhor de aplicações ou avalistas fortes).</li>
              </ul>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/75">
              <h3 className="text-sm font-semibold text-white">Estratégias para baixar o LTV</h3>
              <ol className="mt-3 space-y-2">
                <li>1. Negociar sinal faseado com o vendedor para aumentar a entrada antes da escritura.</li>
                <li>2. Amortizar parte do empréstimo logo após financiamento usando capitais próprios ou poupança.</li>
                <li>3. Avaliar outro imóvel como garantia adicional (hipoteca cruzada) e reduzir financiamento principal.</li>
                <li>4. No Pro, cria cenários com venda parcial do portefólio ou receitas de arrendamento reforçadas.</li>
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
