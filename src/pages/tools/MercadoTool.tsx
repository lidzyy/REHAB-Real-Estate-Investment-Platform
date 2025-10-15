import React, { useCallback, useEffect, useMemo, useState } from 'react'
import RequireAuth from '@/components/RequireAuth'
import { PlanGate } from '@/components/PlanGate'
import { ToolLayout } from '@/components/ToolLayout'
import { useAuth } from '@/components/AuthProvider'
import type { PackId } from '@/lib/auth'

type Region = 'Norte' | 'Centro' | 'Lisboa' | 'Alentejo' | 'Algarve' | 'Ilhas'

type DistrictRow = {
  district: string
  region: Region
  pricePerM2: number
  avgYield: number
  daysToSell: number
  yoyTrend: number
}

type DisplayRow = DistrictRow & { locked?: boolean }

const ALL_DISTRICTS: DistrictRow[] = [
  { district: 'Lisboa', region: 'Lisboa', pricePerM2: 4110, avgYield: 4.1, daysToSell: 68, yoyTrend: 3.2 },
  { district: 'Porto', region: 'Norte', pricePerM2: 3080, avgYield: 4.8, daysToSell: 54, yoyTrend: 2.6 },
  { district: 'Faro', region: 'Algarve', pricePerM2: 2925, avgYield: 5.4, daysToSell: 73, yoyTrend: 4.5 },
  { district: 'Setúbal', region: 'Lisboa', pricePerM2: 2680, avgYield: 4.6, daysToSell: 61, yoyTrend: 3.1 },
  { district: 'Braga', region: 'Norte', pricePerM2: 2460, avgYield: 5.1, daysToSell: 58, yoyTrend: 4.2 },
  { district: 'Aveiro', region: 'Centro', pricePerM2: 2380, avgYield: 4.9, daysToSell: 57, yoyTrend: 3.7 },
  { district: 'Coimbra', region: 'Centro', pricePerM2: 2310, avgYield: 4.7, daysToSell: 62, yoyTrend: 3.0 },
  { district: 'Leiria', region: 'Centro', pricePerM2: 2105, avgYield: 4.9, daysToSell: 65, yoyTrend: 2.8 },
  { district: 'Santarém', region: 'Centro', pricePerM2: 2040, avgYield: 5.3, daysToSell: 69, yoyTrend: 3.4 },
  { district: 'Viana do Castelo', region: 'Norte', pricePerM2: 1980, avgYield: 5.5, daysToSell: 63, yoyTrend: 4.1 },
  { district: 'Vila Real', region: 'Norte', pricePerM2: 1860, avgYield: 5.7, daysToSell: 67, yoyTrend: 3.6 },
  { district: 'Bragança', region: 'Norte', pricePerM2: 1725, avgYield: 5.9, daysToSell: 74, yoyTrend: 2.9 },
  { district: 'Viseu', region: 'Centro', pricePerM2: 1985, avgYield: 5.6, daysToSell: 63, yoyTrend: 4.9 },
  { district: 'Évora', region: 'Alentejo', pricePerM2: 2050, avgYield: 5.2, daysToSell: 70, yoyTrend: 3.3 },
  { district: 'Beja', region: 'Alentejo', pricePerM2: 1820, avgYield: 5.5, daysToSell: 78, yoyTrend: 2.6 },
  { district: 'Castelo Branco', region: 'Centro', pricePerM2: 1895, avgYield: 5.4, daysToSell: 75, yoyTrend: 3.8 },
  { district: 'Madeira', region: 'Ilhas', pricePerM2: 3350, avgYield: 4.4, daysToSell: 76, yoyTrend: 5.2 },
  { district: 'Açores', region: 'Ilhas', pricePerM2: 2580, avgYield: 4.8, daysToSell: 72, yoyTrend: 4.7 },
]

const PREVIEW_DISTRICTS = ALL_DISTRICTS.slice(0, 5)
const PRO_ONLY_DISTRICTS = ALL_DISTRICTS.slice(PREVIEW_DISTRICTS.length)

const REGION_OPTIONS: Array<{ value: Region | 'all'; label: string }> = [
  { value: 'all', label: 'Todos os distritos' },
  { value: 'Lisboa', label: 'Lisboa & Setúbal' },
  { value: 'Norte', label: 'Norte' },
  { value: 'Centro', label: 'Centro' },
  { value: 'Alentejo', label: 'Alentejo' },
  { value: 'Algarve', label: 'Algarve' },
  { value: 'Ilhas', label: 'Ilhas' },
]


const currency = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const formatPercent = (value: number, digits = 1) => `${value >= 0 ? value.toFixed(digits) : value.toFixed(digits)}%`

const PLAN_RANK: Record<PackId, number> = { starter: 0, pro: 1, agencias: 2 }

function normalizePlan(plan?: PackId | null): PackId {
  if (!plan) return 'starter'
  return PLAN_RANK[plan] !== undefined ? plan : 'starter'
}

function averageOf<K extends keyof DistrictRow>(rows: DistrictRow[], key: K) {
  return rows.reduce((acc, row) => acc + Number(row[key] ?? 0), 0) / rows.length
}

export default function MercadoTool() {
  const { user } = useAuth()
  const plan = normalizePlan(user?.subscription?.planId as PackId | undefined)
  const isPro = PLAN_RANK[plan] >= PLAN_RANK.pro

  const dataset = isPro ? ALL_DISTRICTS : PREVIEW_DISTRICTS

  const [searchTerm, setSearchTerm] = useState('')
  const [regionFilter, setRegionFilter] = useState<Region | 'all'>('all')
  const [minYield, setMinYield] = useState(0)
  const [maxDaysToSell, setMaxDaysToSell] = useState(90)
  const [trendFilter, setTrendFilter] = useState<'all' | 'positive' | 'negative'>('all')
  useEffect(() => {
    if (!isPro) {
      setSearchTerm('')
      setRegionFilter('all')
      setMinYield(0)
      setMaxDaysToSell(90)
      setTrendFilter('all')
    }
  }, [isPro])

  const filteredRows = useMemo(() => {
    if (!isPro) return dataset
    const search = searchTerm.trim().toLowerCase()
    return dataset.filter((row) => {
      if (search && !row.district.toLowerCase().includes(search)) return false
      if (regionFilter !== 'all' && row.region !== regionFilter) return false
      if (row.avgYield < minYield) return false
      if (row.daysToSell > maxDaysToSell) return false
      if (trendFilter === 'positive' && row.yoyTrend < 0) return false
      if (trendFilter === 'negative' && row.yoyTrend >= 0) return false
      return true
    })
  }, [dataset, isPro, searchTerm, regionFilter, minYield, maxDaysToSell, trendFilter])

  const statsRows = (isPro ? (filteredRows.length > 0 ? filteredRows : dataset) : dataset)

  const avgPrice = averageOf(statsRows, 'pricePerM2')
  const avgYield = averageOf(statsRows, 'avgYield')
  const avgDays = averageOf(statsRows, 'daysToSell')

  const priceLeader = statsRows.reduce((best, row) => (row.pricePerM2 > best.pricePerM2 ? row : best))
  const topYield = statsRows.reduce((best, row) => (row.avgYield > best.avgYield ? row : best))
  const fastestSale = statsRows.reduce((best, row) => (row.daysToSell < best.daysToSell ? row : best))
  const slowestSale = statsRows.reduce((worst, row) => (row.daysToSell > worst.daysToSell ? row : worst))
  const bestTrend = statsRows.reduce((best, row) => (row.yoyTrend > best.yoyTrend ? row : best))
  const yoyAverage = averageOf(statsRows, 'yoyTrend')

  const priceValues = statsRows.map((row) => row.pricePerM2)
  const yieldValues = statsRows.map((row) => row.avgYield)
  const daysValues = statsRows.map((row) => row.daysToSell)

  const priceMin = Math.min(...priceValues)
  const priceMax = Math.max(...priceValues)
  const yieldMin = Math.min(...yieldValues)
  const yieldMax = Math.max(...yieldValues)
  const daysMin = Math.min(...daysValues)
  const daysMax = Math.max(...daysValues)

  const toProgress = (value: number, min: number, max: number) => {
    if (!Number.isFinite(value) || max - min === 0) return 50
    return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
  }

  const priceProgress = (value: number) => toProgress(value, priceMin, priceMax)
  const yieldProgress = (value: number) => toProgress(value, yieldMin, yieldMax)
  const daysProgress = (value: number) => toProgress(value, daysMin, daysMax)

  const previewCount = PREVIEW_DISTRICTS.length
  const totalRows = ALL_DISTRICTS.length
  const proCount = totalRows - previewCount
  const activeCount = statsRows.length
  const noFilteredResults = isPro && filteredRows.length === 0

  const displayRows: DisplayRow[] = useMemo(() => {
    if (isPro) {
      return filteredRows as DisplayRow[]
    }
    return [
      ...PREVIEW_DISTRICTS.map((row) => ({ ...row })),
      ...PRO_ONLY_DISTRICTS.map((row) => ({ ...row, locked: true as const })),
    ]
  }, [filteredRows, isPro])

  const exportRows = useMemo(
    () => (isPro ? (filteredRows.length > 0 ? filteredRows : ALL_DISTRICTS) : PREVIEW_DISTRICTS),
    [filteredRows, isPro]
  )

  const [page, setPage] = useState(0)
  const PAGE_SIZE = 8

  useEffect(() => {
    if (!isPro) {
      setPage(0)
    }
  }, [isPro, searchTerm, regionFilter, minYield, maxDaysToSell, trendFilter, filteredRows])

  const pagedRows = useMemo(() => {
    if (!isPro) return displayRows
    const rows = displayRows
    const start = page * PAGE_SIZE
    return rows.slice(start, start + PAGE_SIZE)
  }, [displayRows, isPro, page])

  const totalPages = isPro ? Math.max(1, Math.ceil(displayRows.length / PAGE_SIZE)) : 1

  const pulseRows: DisplayRow[] = useMemo(() => {
    if (isPro) {
      if (noFilteredResults) {
        return ALL_DISTRICTS.slice(0, 6) as DisplayRow[]
      }
      const source = pagedRows.length > 0 ? pagedRows : displayRows
      return source.slice(0, 6)
    }
    return displayRows.slice(0, 6)
  }, [displayRows, isPro, noFilteredResults, pagedRows])

  const highlights = [
    {
      id: 'price',
      label: 'Preço médio',
      badge: isPro
        ? `${activeCount} distritos visíveis`
        : proCount > 0
        ? `${previewCount} preview • +${proCount} Pro`
        : `${previewCount} distritos`,
      value: currency.format(Math.round(avgPrice)),
      hint: `Maior preço: ${priceLeader.district} (${currency.format(priceLeader.pricePerM2)}/m²).`,
      delta: `${currency.format(priceMin)} – ${currency.format(priceMax)} faixa atual`,
      progress: priceProgress(avgPrice),
      glow: 'bg-gradient-to-br from-cyan-500/30 via-blue-500/20 to-transparent',
      barGradient: 'from-cyan-400 via-sky-500 to-blue-500',
    },
    {
      id: 'yield',
      label: 'Yield média',
      value: formatPercent(avgYield, 1),
      badge: isPro ? 'Filtro ao vivo' : `Top: ${topYield.district}`,
      hint: `Melhor rendimento: ${topYield.district} (${formatPercent(topYield.avgYield)})`,
      delta:
        avgYield >= 5
          ? `Acima da fasquia de 5% (+${Math.abs(avgYield - 5).toFixed(1)}pp)`
          : `Gap para 5%: -${Math.abs(avgYield - 5).toFixed(1)}pp`,
      progress: yieldProgress(avgYield),
      glow: 'bg-gradient-to-br from-emerald-500/25 via-teal-500/15 to-transparent',
      barGradient: 'from-emerald-400 via-teal-400 to-cyan-400',
    },
    {
      id: 'days',
      label: 'Tempo médio de venda',
      value: `${Math.round(avgDays)} dias`,
      badge: `Venda recorde: ${fastestSale.district}`,
      hint: `Venda mais rápida: ${fastestSale.district} (${fastestSale.daysToSell} dias)`,
      delta: `${fastestSale.daysToSell}d vs ${slowestSale.daysToSell}d na amostra`,
      progress: 100 - daysProgress(avgDays),
      glow: 'bg-gradient-to-br from-amber-500/25 via-orange-500/15 to-transparent',
      barGradient: 'from-amber-400 via-orange-400 to-pink-500',
    },
  ]
  const layoutTitle = 'Mercado por Distrito'
  const layoutSubtitle = isPro
    ? `Feed completo com ${totalRows} distritos (inclui ilhas), filtros ao vivo e exportações automáticas prontas a agendar.`
    : `Preview com ${previewCount} distritos: preço, yield e velocidade de venda dos últimos 90 dias. Vê o que desbloqueias quando ativares o plano Pro.`
  const pulseTitle = isPro ? 'Pulso dos distritos filtrados' : 'Pulso dos distritos (preview)'
  const comparisonTitle = isPro ? 'Modo Pro em tempo real' : 'Preview vs. Pro'
  const comparisonPreviewValue = isPro ? `${activeCount} distritos visíveis` : `${previewCount} (preview)`
  const comparisonArrow = isPro ? 'Filtros ativos' : '→ 18 + ilhas'
  const comparisonCopy = isPro
    ? 'Aplica filtros por região, yield, velocidade de venda e tendência YoY. Exportações automáticas usam sempre o dataset filtrado.'
    : 'Faz upgrade para desbloquear 18 distritos + ilhas, histórico de 24 meses, filtros dinâmicos e exportações automáticas.'

  const exportData = useCallback(
    (format: 'csv' | 'xlsx') => {
      const headers = ['Distrito', 'Região', 'Preço €/m²', 'Yield média (%)', 'Tempo médio (dias)', 'Variação YoY (%)']
      const rows = exportRows.map((row) => [
        row.district,
        row.region,
        row.pricePerM2.toString(),
        row.avgYield.toFixed(2),
        row.daysToSell.toString(),
        row.yoyTrend.toFixed(2),
      ])
      const csvContent = [headers, ...rows]
        .map((line) =>
          line
            .map((value) => {
              const needsQuotes = /[;,\"\n]/.test(value)
              const escaped = value.replace(/"/g, '""')
              return needsQuotes ? `"${escaped}"` : escaped
            })
            .join(';'),
        )
        .join('\n')

      const blob =
        format === 'csv'
          ? new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
          : new Blob([csvContent], { type: 'application/vnd.ms-excel' })

      const url = URL.createObjectURL(blob)
      const stamp = new Date().toISOString().slice(0, 10)
      const extension = format === 'csv' ? 'csv' : 'xlsx'
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `mercado-distritos-${stamp}.${extension}`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    },
    [exportRows],
  )

  const lisboaPrice = ALL_DISTRICTS.find((row) => row.district === 'Lisboa')?.pricePerM2 ?? 0
  const faroPrice = ALL_DISTRICTS.find((row) => row.district === 'Faro')?.pricePerM2 ?? 0
  const lisboaVsFaroDiff = currency.format(lisboaPrice - faroPrice)

  return (
    <RequireAuth>
      <PlanGate minPlan="starter">
        <ToolLayout
          title={layoutTitle}
          subtitle={layoutSubtitle}
          upgradeHint={
            isPro
              ? undefined
              : 'No plano Pro tens 18 distritos + ilhas, histórico de 24 meses, filtros em tempo real e exportações automáticas prontas a usar.'
          }
          actions={highlights.map((item) => (
            <div
              key={item.id}
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.05] px-5 py-5 shadow-[0_18px_48px_rgba(0,0,0,0.22)] backdrop-blur transition hover:border-white/25"
            >
              <div className={`pointer-events-none absolute inset-0 opacity-0 transition duration-500 group-hover:opacity-100 ${item.glow}`} />
              <div className="relative">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wide text-white/60">
                  <span className="text-white/70">{item.label}</span>
                  {item.badge && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-white/70">
                      {item.badge}
                    </span>
                  )}
                </div>
                <div className="mt-3 text-3xl font-semibold text-white">{item.value}</div>
                <div className="mt-2 text-xs text-white/65">{item.hint}</div>
                {item.delta && <div className="mt-3 text-[11px] uppercase tracking-wide text-white/45">{item.delta}</div>}
                {typeof item.progress === 'number' && (
                  <div className="mt-3 h-1.5 rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${item.barGradient}`}
                      style={{ width: `${Math.max(12, Math.min(100, Math.round(item.progress)))}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
        >
          {isPro && (
            <div className="mb-6 rounded-3xl border border-white/10 bg-white/[0.04] p-5 text-xs text-white/70 shadow-[0_18px_50px_rgba(15,23,42,0.35)]">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <h2 className="text-sm font-semibold text-white">Filtros em tempo real</h2>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('')
                    setRegionFilter('all')
                    setMinYield(0)
                    setMaxDaysToSell(90)
                    setTrendFilter('all')
                  }}
                  disabled={!searchTerm && regionFilter === 'all' && minYield === 0 && maxDaysToSell === 90 && trendFilter === 'all'}
                  className="inline-flex items-center gap-2 self-start rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white transition hover:border-white/30 hover:bg-white/12 disabled:cursor-not-allowed disabled:border-white/5 disabled:text-white/40"
                >
                  Limpar filtros
                </button>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <label className="flex flex-col gap-2">
                  <span className="text-white/75">Pesquisa</span>
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Distrito ou palavra-chave"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-white/75">Região</span>
                  <select
                    value={regionFilter}
                    onChange={(event) => setRegionFilter(event.target.value as Region | 'all')}
                    className="w-full rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                  >
                    {REGION_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value} className="bg-slate-900 text-white">
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-white/75">Yield mínima ({minYield.toFixed(1)}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={8}
                    step={0.1}
                    value={minYield}
                    onChange={(event) => setMinYield(Number(event.target.value))}
                    className="accent-cyan-400"
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-white/75">Tempo máximo de venda ({maxDaysToSell} dias)</span>
                  <input
                    type="range"
                    min={40}
                    max={120}
                    step={5}
                    value={maxDaysToSell}
                    onChange={(event) => setMaxDaysToSell(Number(event.target.value))}
                    className="accent-fuchsia-400"
                  />
                </label>
                <div className="flex flex-col gap-2 lg:col-span-2">
                  <span className="text-white/75">Variação YoY</span>
                  <div className="flex flex-wrap gap-2">
                    {['all', 'positive', 'negative'].map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setTrendFilter(option as 'all' | 'positive' | 'negative')}
                        className={`inline-flex items-center justify-center rounded-xl border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide transition ${
                          trendFilter === option
                            ? 'border-cyan-400/60 bg-cyan-500/20 text-white'
                            : 'border-white/15 bg-white/[0.06] text-white/65 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {option === 'all' ? 'Todas' : option === 'positive' ? 'Positiva' : 'Negativa'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

              <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr),minmax(0,1fr)]">
            <section className="space-y-5 rounded-3xl border border-white/10 bg-white/[0.03] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.25)]">
              <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">Amostra de indicadores (últimos 90 dias)</h2>
                  <p className="mt-1 text-sm text-white/60">
                    Valores baseados em listings residenciais e operações fechadas. Úteis para benchmarking rápido antes de
                    avançar para análise aprofundada.
                  </p>
                </div>
                {isPro && totalPages > 1 && (
                  <div className="inline-flex items-center gap-2 self-start rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white/70 sm:self-auto">
                    <span className="hidden sm:inline">Página {page + 1} de {totalPages}</span>
                    <button
                      type="button"
                      onClick={() => setPage((prev) => Math.max(0, prev - 1))}
                      disabled={page === 0}
                      className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white transition hover:border-white/30 hover:bg-white/10 disabled:cursor-not-allowed disabled:border-white/5 disabled:text-white/40"
                    >
                      Anterior
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage((prev) => Math.min(totalPages - 1, prev + 1))}
                      disabled={page >= totalPages - 1}
                      className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white transition hover:border-white/30 hover:bg-white/10 disabled:cursor-not-allowed disabled:border-white/5 disabled:text-white/40"
                    >
                      Próxima
                    </button>
                  </div>
                )}
              </header>
              <div className="overflow-hidden rounded-2xl border border-white/10">
                <table className="min-w-full divide-y divide-white/10 text-sm">
                  <thead className="bg-white/5 text-left text-xs uppercase tracking-wide text-white/60">
                    <tr>
                      <th className="px-4 py-3">Distrito</th>
                      <th className="px-4 py-3">Preço médio €/m²</th>
                      <th className="px-4 py-3">Yield média</th>
                      <th className="px-4 py-3">Tempo médio de venda</th>
                      <th className="px-4 py-3">Variação YoY</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isPro && noFilteredResults ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-sm text-white/60">
                          Nenhum distrito corresponde aos filtros aplicados. Ajusta a pesquisa ou os limites para ver resultados.
                        </td>
                      </tr>
                    ) : (
                      pagedRows.map((row) => {
                        const lockedForPlan = Boolean(row.locked && !isPro)
                        if (lockedForPlan) {
                          return (
                            <tr key={row.district} className="bg-slate-950/40 text-white/65">
                              <td className="px-4 py-3 font-semibold text-white/80">
                                <span className="flex flex-col">
                                  <span className="flex items-center gap-2">
                                    {row.district}
                                    <span className="inline-flex items-center rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-100">
                                      Pro
                                    </span>
                                  </span>
                                  <span className="mt-1 text-[11px] font-medium uppercase tracking-wide text-white/35">
                                    {row.region}
                                  </span>
                                </span>
                              </td>
                              <td className="px-4 py-3 text-white/40" colSpan={4}>
                                Dados completos desbloqueados no plano Pro (preço €/m², yield, tempo de venda e variação YoY).
                              </td>
                            </tr>
                          )
                        }

                        return (
                          <tr
                            key={row.district}
                            className="bg-slate-950/40 text-white/75 transition hover:bg-white/5 hover:text-white"
                          >
                            <td className="px-4 py-3 font-semibold text-white">
                              <span className="block">{row.district}</span>
                              <span className="mt-1 block text-[11px] font-medium uppercase tracking-wide text-white/35">
                                {row.region}
                              </span>
                            </td>
                            <td className="px-4 py-3">{currency.format(row.pricePerM2)}</td>
                            <td className="px-4 py-3">{formatPercent(row.avgYield)}</td>
                            <td className="px-4 py-3">{row.daysToSell} dias</td>
                            <td
                              className={
                                row.yoyTrend >= 0
                                  ? 'px-4 py-3 font-semibold text-emerald-300'
                                  : 'px-4 py-3 font-semibold text-rose-300'
                              }
                            >
                              {row.yoyTrend >= 0 ? '+' : ''}
                              {formatPercent(row.yoyTrend)}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="text-sm font-semibold text-white">{pulseTitle}</h3>
                  <span className="text-xs uppercase tracking-wide text-white/45">
                    Atualização rolling • média {Math.round(avgDays)} dias / {formatPercent(yoyAverage, 1)} YoY
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {pulseRows.map((row) => {
                    const lockedForPlan = Boolean(row.locked && !isPro)
                    return (
                      <div
                        key={row.district}
                        className={`relative overflow-hidden rounded-2xl border ${
                          lockedForPlan ? 'border-dashed border-cyan-400/40 bg-white/[0.02]' : 'border-white/10 bg-white/[0.04]'
                        } p-4 text-xs text-white/65 transition ${lockedForPlan ? '' : 'hover:border-white/20'}`}
                      >
                        {!lockedForPlan && (
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-transparent opacity-0 transition duration-500 hover:opacity-100" />
                        )}
                        {lockedForPlan ? (
                          <div className="flex h-full flex-col justify-between gap-3 text-white/60">
                            <div className="flex items-center gap-2 text-[11px] uppercase tracking-wide">
                              <span className="text-sm font-semibold text-white/80">{row.district}</span>
                              <span className="inline-flex items-center rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-100">
                                Pro
                              </span>
                            </div>
                            <p className="text-sm leading-relaxed text-white/60">
                              Dados detalhados (preço, yield, tempo de venda, YoY) disponíveis no feed Pro.
                            </p>
                            <a
                              href="/planos"
                              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/80 transition hover:border-white/30 hover:bg-white/10"
                            >
                              Desbloquear →
                            </a>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center justify-between text-[11px] uppercase tracking-wide">
                              <span className="flex items-center gap-2 text-sm font-semibold text-white">
                                {row.district}
                                {row.locked && isPro && (
                                  <span className="inline-flex items-center rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-100">
                                    Pro
                                  </span>
                                )}
                              </span>
                              <span className={row.yoyTrend >= 0 ? 'text-emerald-200/80' : 'text-rose-200/80'}>
                                {row.yoyTrend >= 0 ? 'Trend ↑' : 'Trend ↓'}
                              </span>
                            </div>
                            <div className="mt-3 space-y-3">
                              <div>
                                <span className="text-white/55">Preço €/m²</span>
                                <div className="mt-1 flex items-baseline gap-2">
                                  <span className="text-lg font-semibold text-white">{currency.format(row.pricePerM2)}</span>
                                  <span className="text-[11px] uppercase tracking-wide text-white/45">
                                    {row.yoyTrend >= 0 ? '+' : '-'}
                                    {formatPercent(Math.abs(row.yoyTrend), 1)} YoY
                                  </span>
                                </div>
                                <div className="mt-2 h-1.5 rounded-full bg-white/8">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-600"
                                    style={{
                                      width: `${Math.max(14, Math.min(100, Math.round(priceProgress(row.pricePerM2))))}%`,
                                    }}
                                  />
                                </div>
                              </div>
                              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-white/65">
                                <span className="text-white/80">Yield {formatPercent(row.avgYield, 1)}</span>
                                <span className="ml-2 text-white/50">• {row.daysToSell} dias para vender</span>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="grid gap-3 text-xs text-white/55 md:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                  <strong className="block text-white/80">Top yield</strong>
                  {topYield.district} lidera nas yields com {formatPercent(topYield.avgYield)} apoiado por procura turística e
                  arrendamento flexível.
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                  <strong className="block text-white/80">Maior aceleração</strong>
                  {bestTrend.district} apresenta a maior variação anual (+{formatPercent(bestTrend.yoyTrend)}) — monitoriza
                  pressão de preços e stock.
                </div>
              </div>
            </section>

            <aside className="space-y-6">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/80 shadow-[0_24px_80px_rgba(0,0,0,0.25)]">
                <div className="pointer-events-none absolute -top-16 right-0 h-32 w-32 rounded-full bg-cyan-500/20 blur-3xl" />
                <h3 className="text-sm font-semibold text-white">Insights rápidos</h3>
                <ul className="mt-3 space-y-2">
                  <li>• {fastestSale.district} escoa stock ~{fastestSale.daysToSell} dias — mercado mais líquido.</li>
                  <li>• Diferença de preço entre Lisboa e Faro: {lisboaVsFaroDiff}/m².</li>
                  <li>
                    • Yield média da amostra está {avgYield >= 5 ? 'acima' : 'abaixo'} da referência de 5% para arrendamento urbano
                    ({formatPercent(avgYield, 1)}).
                  </li>
                </ul>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/80 shadow-[0_18px_48px_rgba(0,0,0,0.18)]">
                <h3 className="text-sm font-semibold text-white">Exportar dados filtrados</h3>
                <p className="mt-2 text-xs text-white/70">
                  Descarrega o dataset atual em CSV ou Excel para continuar análises, alimentar dashboards ou partilhar com a equipa.
                  No plano Pro, a exportação inclui exatamente os distritos que vês na tabela (filtros ativos).
                </p>
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => exportData('csv')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/10"
                  >
                    Exportar CSV
                  </button>
                </div>
                <div className="mt-3 space-y-2 text-xs text-white/65">
                  <p>
                    {isPro
                      ? `Inclui ${exportRows.length} distritos (18 + ilhas quando não há filtros).`
                      : 'Inclui apenas os 5 distritos disponíveis na preview.'}
                  </p>
                  <ul className="space-y-1 pl-4 text-white/55">
                    <li className="list-disc">Campos exportados: distrito, região, preço €/m², yield média, tempo de venda e variação YoY.</li>
                    <li className="list-disc">Ideal para comparar com dados internos, construir relatórios ou preparar apresentações.</li>
                  </ul>
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/80">
                <h3 className="text-sm font-semibold text-white">Como usar estes dados</h3>
                <ol className="mt-3 space-y-2">
                  <li>1. Valida se a tua proposta está alinhada com preço/m² de mercado.</li>
                  <li>2. Ajusta CAP rate usando a yield média por distrito.</li>
                  <li>3. Estima velocidade de saída: {Math.round(avgDays)} dias → ajusta cronograma de financiamento.</li>
                </ol>
              </div>

              {!isPro && (
                <div className="relative overflow-hidden rounded-3xl border border-cyan-400/40 bg-gradient-to-br from-cyan-500/20 via-sky-500/10 to-blue-500/30 p-6 text-sm text-cyan-50 shadow-[0_24px_80px_rgba(8,132,161,0.25)]">
                  <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-white/25 blur-3xl opacity-40" />
                  <h3 className="text-sm font-semibold text-white">Desbloqueia o modo Pro</h3>
                  <p className="mt-2 text-xs text-cyan-100/90">
                    Feed vivo ligado a portais e escrituras, pronto para análises comparativas e relatórios para clientes.
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-cyan-50">
                    <li>• 18 distritos + ilhas com atualização diária.</li>
                    <li>• Mapas de calor por tipologia, área e estado do imóvel.</li>
                    <li>• Alertas automáticos de variação de preço, stock e velocidade de venda.</li>
                  </ul>
                  <a
                    href="/planos"
                    className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:border-white/40 hover:bg-white/20"
                  >
                    Quero o Pro →
                  </a>
                </div>
              )}
            </aside>
          </div>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/75">
              <h3 className="text-sm font-semibold text-white">Checklist para análise rápida</h3>
              <ul className="mt-3 space-y-2">
                <li>• Cruza estes valores com dados internos ou portais regionais para confirmar tendência.</li>
                <li>• Ajusta para tipologia (T1, T2, moradias) — os valores aqui são médias agregadas.</li>
                <li>• Considera sazonalidade: no Pro, ativa alertas semanais para captar mudanças rápidas.</li>
              </ul>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/75">
              <h3 className="text-sm font-semibold text-white">{comparisonTitle}</h3>
              <div className="mt-3 space-y-3 text-xs text-white/70">
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-3 py-2">
                  <span>Distritos ativos</span>
                  <span className="font-medium text-white">{comparisonPreviewValue}</span>
                  <span className="text-cyan-200">{comparisonArrow}</span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-3 py-2">
                  <span>Profundidade temporal</span>
                  <span className="font-medium text-white">90 dias</span>
                  <span className="text-cyan-200">→ 24 meses + alertas</span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-3 py-2">
                  <span>Interação</span>
                  <span className="font-medium text-white">Tabela estática</span>
                  <span className="text-cyan-200">→ Mapa, filtros e exportação</span>
                </div>
                <p className="mt-4 text-white/60">{comparisonCopy}</p>
              </div>
            </div>
          </section>
        </ToolLayout>
      </PlanGate>
    </RequireAuth>
  )
}
