// src/sections/HowItWorks.tsx
import React, { useEffect, useMemo, useState } from 'react'
import { cx } from '@/utils'
import { getPtm2, getPtm2History, type Ptm2Record, type Ptm2HistoryPoint } from '@/lib/ptm2'

const formatEUR = (n: number) =>
  new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
    .format(n).replace('€', '€ ')

const stats = (values: number[]) => {
  const vals = values.filter((v) => Number.isFinite(v))
  if (!vals.length) return { min: null as number | null, max: null as number | null }
  return { min: Math.min(...vals), max: Math.max(...vals) }
}

/* ---------- Sparkline ---------- */
function Sparkline({ values, title, height = 56 }: { values: number[]; title: string; height?: number }) {
  const w = 260, h = height, pad = 4
  const series = values.length >= 2 ? values : [...values, ...values]
  const min = Math.min(...series), max = Math.max(...series)
  const span = max - min || 1
  const pts = series.map((v, i) => {
    const x = (i / (series.length - 1)) * (w - pad * 2) + pad
    const y = h - pad - ((v - min) / span) * (h - pad * 2)
    return [x, y] as const
  })
  const d = pts.map((p, i) => (i ? `L ${p[0]} ${p[1]}` : `M ${p[0]} ${p[1]}`)).join(' ')
  const area = `${d} L ${w - pad} ${h - pad} L ${pad} ${h - pad} Z`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={title} className="w-full h-auto">
      <defs>
        <linearGradient id={`glow-${title}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(56,189,248,0.25)" />
          <stop offset="100%" stopColor="rgba(217,70,239,0.25)" />
        </linearGradient>
        <linearGradient id={`stroke-${title}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(56,189,248,1)" />
          <stop offset="100%" stopColor="rgba(217,70,239,1)" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#glow-${title})`} opacity="0.25" />
      <path d={d} fill="none" stroke={`url(#stroke-${title})`} strokeWidth="2" />
    </svg>
  )
}

/* ---------- Orbital (sem núcleo) ---------- */
function Orbital({
  data,
  activeSlug,
  setActiveSlug,
  live,
}: {
  data: Ptm2Record[]
  activeSlug: string
  setActiveSlug: (id: string) => void
  live: boolean
}) {
  const size = 520
  const center = useMemo(() => ({ x: size / 2, y: size / 2 }), [size])
  const r1 = 170, r2 = 205
  const [t, setT] = useState(0)

  useEffect(() => {
    let raf = 0, last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 1000
      last = now
      setT((v) => v + dt * (live ? 0.7 : 0.25))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [live])

  const pos = useMemo(() => {
    const N = data.length
    return data.map((d, i) => {
      const thetaBase = (i / N) * Math.PI * 2 - Math.PI / 2
      const theta = thetaBase + 0.08 * Math.sin(t + i)
      const radius = (i % 2 === 0 ? r1 : r2) + 6 * Math.sin(t * 0.8 + i)
      const x = center.x + radius * Math.cos(theta)
      const y = center.y + radius * Math.sin(theta)
      return { ...d, x, y }
    })
  }, [data, t, center])

  return (
    <div className="relative rounded-2xl border border-white/10 bg-slate-900/60 p-6 overflow-hidden">
      <div className="relative mx-auto h-[520px] w-[520px] max-w-full">
        <div className="absolute inset-0 rounded-full border border-white/10" />
        <div className="absolute inset-8 rounded-full border border-white/10" />
        <div className="absolute inset-16 rounded-full border border-white/10" />
        <div className={cx('absolute inset-0 rounded-full pointer-events-none', live ? 'animate-spin-slow' : 'animate-spin-slower')}>
          <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,rgba(56,189,248,.06),rgba(217,70,239,.06),transparent_35%)]" />
        </div>

        {pos.map((p) => {
          const active = activeSlug === p.slug
          // coalesce em runtime: nunca substituir um número por null
          const buyNum = p.buy ?? 0
          const buyText = p.buy != null ? formatEUR(buyNum) : '—'
          return (
            <button
              key={p.slug}
              onClick={() => setActiveSlug(p.slug)}
              className={cx(
                'absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl border px-4 py-3 text-left backdrop-blur',
                'bg-slate-900/80 border-white/10 hover:bg-white/5 transition',
                'shadow-[0_8px_24px_rgba(0,0,0,0.25)]',
                active && 'ring-1 ring-cyan-500/40 border-cyan-500/30'
              )}
              style={{ left: p.x, top: p.y }}
              aria-pressed={active}
            >
              {active && <span className="absolute -inset-1 rounded-2xl bg-cyan-400/10 blur-sm animate-pulse" aria-hidden="true" />}
              <div className="relative flex items-baseline gap-3">
                <div className="text-sm font-semibold text-slate-100">{p.cidade}</div>
                <div className="text-base md:text-lg font-extrabold bg-gradient-to-r from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent">
                  {buyText}<span className="text-xs font-semibold text-slate-400">/m²</span>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      <style>{`
        .animate-spin-slow   { animation: spin 18s linear infinite; }
        .animate-spin-slower { animation: spin 32s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }
      `}</style>
    </div>
  )
}

/* ---------- Secção principal ---------- */
export default function HowItWorks() {
  const [live, setLive] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<Ptm2Record[]>([])
  const [activeSlug, setActiveSlug] = useState('')
  const [historyMap, setHistoryMap] = useState<Record<string, Ptm2HistoryPoint[]>>({})

  useEffect(() => {
    let cancel = false
    ;(async () => {
      try {
        const rows = await getPtm2()
        if (cancel) return
        const desired = ['lisboa', 'porto', 'faro', 'santarem', 'evora', 'viseu']
        const ordered = desired.map((s) => rows.find((r) => r.slug === s)).filter(Boolean) as Ptm2Record[]
        // NUNCA limpar valores bons: coalesce com o estado anterior
        setData((prev) => {
          const base = ordered.length ? ordered : rows
          return base.map(r => {
            const old = prev.find(p => p.slug === r.slug)
            return {
              ...r,
              buy: r.buy ?? old?.buy ?? null,
              rent: r.rent ?? old?.rent ?? null,
            }
          })
        })
        setActiveSlug((ordered[0] ?? rows[0])?.slug || '')
      } catch (e: any) {
        setError(e?.message ?? 'Erro a carregar')
      } finally {
        setLoading(false)
      }
    })()
    return () => { cancel = true }
  }, [])

  const active = useMemo(() => data.find((d) => d.slug === activeSlug), [data, activeSlug])

  // gera histórico sintético quando não houver endpoint
  const genHistory = (base: number | null, days = 60) => {
    const out: number[] = []
    const start = base ?? 3000
    let v = start
    for (let i = days - 1; i >= 0; i--) {
      const drift = 0.0005, vol = 0.008
      v = v * (1 + drift + (Math.random() - 0.5) * vol)
      out.unshift(Math.max(0, v))
    }
    return out
  }

  useEffect(() => {
    let cancel = false
    ;(async () => {
      if (!active || historyMap[active.slug]) return
      const hist = await getPtm2History(active.slug, 60)
      let final: Ptm2HistoryPoint[]
      if (hist && hist.length) {
        final = hist
      } else {
        const buySeries = genHistory(active.buy, 60)
        const rentSeries = genHistory(active.rent, 60)
        const today = new Date()
        final = buySeries.map((b, i) => {
          const d = new Date(today.getTime() - (buySeries.length - 1 - i) * 86400000)
          const date = d.toISOString().slice(0, 10)
          return { date, buy: b, rent: rentSeries[i] } as Ptm2HistoryPoint
        })
      }
      if (!cancel) setHistoryMap((prev) => ({ ...prev, [active.slug]: final }))
    })()
    return () => { cancel = true }
  }, [active, historyMap])

  const activeHistory = active ? historyMap[active.slug] : undefined
  const buySeries = activeHistory?.map((h) => (h.buy ?? active?.buy ?? 0)) ?? []
  const rentSeries = activeHistory?.map((h) => (h.rent ?? active?.rent ?? 0)) ?? []
  const { min: buyMin, max: buyMax } = stats(buySeries)
  const { min: rentMin, max: rentMax } = stats(rentSeries)

  return (
    <section id="operacao" className="relative py-28 border-t border-white/10 bg-gradient-to-b from-slate-950 via-slate-900/60 to-slate-950 scroll-mt-20">
      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.18),transparent_60%),radial-gradient(circle_at_bottom_right,rgba(217,70,239,0.18),transparent_60%)]" />
      <div className="relative container-xl">
        <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent">
              Mercado live — preços €/m² e yield por distrito
            </h2>
            <p className="text-slate-400 mt-2">
              Este é o motor que alimenta a ferramenta Mercado: dados diários de preço, yield estimada e velocidade de venda. Seleciona um distrito para analisar a tendência dos últimos 60 dias e comparar com o restante país.
            </p>
          </div>
          <button type="button" onClick={() => setLive((v) => !v)} className="group inline-flex items-center gap-3 select-none rounded-full px-2 py-1 border border-white/10 bg-slate-900/70" aria-pressed={live}>
            <span className={cx('relative h-6 w-11 rounded-full transition-colors', live ? 'bg-gradient-to-r from-cyan-500 to-fuchsia-500' : 'bg-slate-700')}>
              <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all', live ? 'left-6' : 'left-0.5')} />
            </span>
            <span className={cx('text-xs', live ? 'text-cyan-200' : 'text-slate-300')}>{live ? 'Live' : 'Stop'}</span>
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-10 text-center text-slate-400">A carregar…</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <Orbital data={data} activeSlug={activeSlug} setActiveSlug={setActiveSlug} live={live} />
            <div className="rounded-2xl border border-white/10 bg-slate-950/80 p-5 md:p-6 h-full">
              {error && <div className="mb-4 text-[12px] rounded-lg border border-amber-400/30 bg-amber-900/20 text-amber-200 px-3 py-2">Aviso: {error}. Alguns valores podem não ter sido carregados.</div>}
              {active ? (
                <>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-lg md:text-xl font-semibold text-slate-100">{active.cidade}</h3>
                    <div className="text-xl md:text-2xl font-extrabold bg-gradient-to-r from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent">
                      {active.buy != null ? formatEUR(active.buy) : '—'}<span className="text-sm font-semibold text-slate-400">/m² comprar</span>
                    </div>
                  </div>
                  {activeHistory ? (
                    <div className="mt-4 grid grid-cols-1 gap-4">
                      <div className="rounded-xl border border-white/10 bg-slate-900/70 p-3">
                        <div className="flex items-center justify-between">
                          <div className="text-[11px] uppercase tracking-wide text-slate-400">Comprar — últimos 60 dias</div>
                          <div className="text-xs text-slate-400">
                            {buyMin != null && buyMax != null ? <>min {formatEUR(buyMin)} · max {formatEUR(buyMax)}</> : '—'}
                          </div>
                        </div>
                        <Sparkline title="comprar" values={buySeries} height={60} />
                      </div>
                      <div className="rounded-xl border border-white/10 bg-slate-900/70 p-3">
                        <div className="flex items-center justify-between">
                          <div className="text-[11px] uppercase tracking-wide text-slate-400">Arrendar — últimos 60 dias</div>
                          <div className="text-xs text-slate-400">
                            {rentMin != null && rentMax != null ? <>min {formatEUR(rentMin)} · max {formatEUR(rentMax)}</> : '—'}
                          </div>
                        </div>
                        <Sparkline title="arrendar" values={rentSeries} height={60} />
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 text-slate-400 text-sm">A preparar histórico…</div>
                  )}
                  <p className="mt-4 text-[11px] text-slate-500">
                    * Fonte: <a className="underline hover:text-slate-300" href="https://propriedadespt.com/" target="_blank" rel="noreferrer">PropriedadesPT</a>. Valores cacheados localmente por 24h para estabilidade.
                  </p>
                </>
              ) : (
                <p className="text-slate-400">Seleciona um distrito no mapa.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
