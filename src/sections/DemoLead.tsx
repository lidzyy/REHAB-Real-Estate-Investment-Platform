// src/sections/DemoLead.tsx
import { useEffect, useMemo, useState } from 'react'
import { cx } from '@/utils'

type PlanTag = 'PRO' | 'AGÊNCIAS'
type Purpose = 'HPP' | 'SEC'

/* --------------------- Analytics helper (opcional) --------------------- */
const track = (event: string, props: Record<string, any> = {}) => {
  try {
    ;(window as any).dataLayer?.push({ event, ...props })
  } catch {}
  if (!(window as any).dataLayer) console.info('[track]', event, props)
}

/* --------------------- UI utils --------------------- */
function LockBadge({ tag }: { tag: PlanTag }) {
  const cls =
    tag === 'PRO'
      ? 'bg-gradient-to-r from-cyan-500 to-fuchsia-500 text-white'
      : 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
  return (
    <span className={cx('text-[10px] md:text-xs font-semibold tracking-wide px-3 py-1 rounded-full', cls)}>
      {tag}
    </span>
  )
}

function PreviewSkeletonBoxes() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {[0, 1].map((i) => (
        <div
          key={i}
          className="relative h-20 rounded-xl overflow-hidden border border-white/10 bg-slate-900/60 backdrop-blur"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(56,189,248,0.25),transparent_40%),radial-gradient(circle_at_70%_80%,rgba(217,70,239,0.22),transparent_45%)]" />
          <div className="absolute inset-0 animate-pulse bg-[linear-gradient(110deg,transparent_0%,rgba(255,255,255,0.08)_40%,transparent_60%)] bg-[length:200%_100%]" />
          <div className="absolute inset-0 backdrop-blur-sm bg-slate-950/40" />
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 h-1 w-20 rounded-full bg-gradient-to-r from-cyan-500/40 to-fuchsia-500/40" />
        </div>
      ))}
    </div>
  )
}

/* --------------------- Card bloqueado --------------------- */
function LockedCard({
  title,
  tag,
  ctaText = 'Desbloquear',
}: {
  title: string
  tag: PlanTag
  ctaText?: string
}) {
  const tagIsPro = tag === 'PRO'

  return (
    <div className="h-full">
      <div className="group relative h-full rounded-2xl p-[1px] bg-gradient-to-r from-cyan-500/20 via-fuchsia-500/10 to-cyan-500/20 transition-shadow hover:shadow-[0_0_30px_rgba(56,189,248,0.15)]">
        <div className="relative h-full rounded-2xl bg-slate-900/90 border border-white/10 p-5 backdrop-blur-md overflow-hidden flex flex-col">
          {/* glow subtil */}
          <div className="pointer-events-none absolute -top-28 -right-28 h-64 w-64 rounded-full blur-3xl opacity-20 bg-gradient-to-br from-cyan-500/30 to-fuchsia-500/30" />

          {/* header */}
          <div className="relative z-10 flex items-center justify-between mb-4">
            <h4 className="text-sm md:text-base font-semibold text-slate-100">{title}</h4>
            <LockBadge tag={tag} />
          </div>

          {/* preview (flex-grow) */}
          <div className="relative z-10">
            <PreviewSkeletonBoxes />
          </div>

          {/* footer colado ao fundo */}
          <div className="relative z-10 mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-300/85 text-xs">
              <svg width="14" height="14" viewBox="0 0 24 24" className="opacity-80">
                <path fill="currentColor" d="M17 8V7a5 5 0 1 0-10 0v1H5v14h14V8zm-8 0V7a3 3 0 1 1 6 0v1z" />
              </svg>
              <span>Conteúdo bloqueado</span>
            </div>

            {/* CTA direta para #planos com tracking */}
            <a
              href="#planos"
              onClick={() => track('unlock_click', { feature: title, plan: tag })}
              className="inline-block px-3 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-fuchsia-500 text-white text-xs font-medium hover:opacity-90"
            >
              {ctaText}
            </a>
          </div>

          <p className="relative z-10 mt-2 text-[11px] text-slate-500">
            Exclusivo para subscritores{' '}
            <span className={cx(tagIsPro ? 'text-cyan-300' : 'text-emerald-300', 'font-medium')}>{tag}</span>
          </p>
        </div>
      </div>
    </div>
  )
}

/* ===================== MINI SIMULADOR (ABERTO) ===================== */
function MiniStampSimulator() {
  // strings para digitação fluida
  const [priceStr, setPriceStr] = useState('200000')
  const [ltvStr, setLtvStr] = useState('80')
  const [purpose, setPurpose] = useState<Purpose>('HPP')
  const [includeDeed, setIncludeDeed] = useState(true)
  const [deedStr, setDeedStr] = useState('1200')
  const [registryStr, setRegistryStr] = useState('250')

  const sanitizeNumeric = (
    s: string,
    { allowDecimal = true, clamp0to100 = false }: { allowDecimal?: boolean; clamp0to100?: boolean } = {}
  ) => {
    if (!s) return ''
    let t = s.replace(/[^\d,\.]/g, '')
    if (!allowDecimal) {
      t = t.replace(/[.,]/g, '')
    } else {
      const ci = t.indexOf(',')
      const di = t.indexOf('.')
      const first = ci === -1 ? di : di === -1 ? ci : Math.min(ci, di)
      if (first >= 0) {
        const head = t.slice(0, first + 1)
        const tail = t.slice(first + 1).replace(/[.,]/g, '')
        t = head + tail
      }
    }
    if (clamp0to100 && t && !/[.,]/.test(t)) {
      const n = parseInt(t, 10)
      if (!isNaN(n)) t = String(Math.max(0, Math.min(100, n)))
    }
    return t
  }

  const toNumber = (s: string) => {
    if (!s) return 0
    const cleaned = s.replace(/\s/g, '').replace(/\./g, '').replace(',', '.')
    const n = parseFloat(cleaned)
    return Number.isFinite(n) ? n : 0
  }

  // IMT por faixas (demo; não oficial)
  const estimateImtRange = (valor: number, tipo: Purpose) => {
    let minPct = 0, maxPct = 0
    if (tipo === 'HPP') {
      if (valor < 150_000) { minPct = 0.00; maxPct = 0.02 }
      else if (valor < 300_000) { minPct = 0.02; maxPct = 0.05 }
      else if (valor < 600_000) { minPct = 0.04; maxPct = 0.07 }
      else { minPct = 0.06; maxPct = 0.08 }
    } else {
      if (valor < 150_000) { minPct = 0.01; maxPct = 0.03 }
      else if (valor < 300_000) { minPct = 0.04; maxPct = 0.07 }
      else if (valor < 600_000) { minPct = 0.06; maxPct = 0.08 }
      else { minPct = 0.07; maxPct = 0.085 }
    }
    const midPct = (minPct + maxPct) / 2
    return { min: valor * minPct, max: valor * maxPct, mid: valor * midPct }
  }

  const result = useMemo(() => {
    const price = toNumber(priceStr)
    const ltvPct = Math.max(0, Math.min(100, toNumber(ltvStr)))
    const deed = toNumber(deedStr)
    const reg = toNumber(registryStr)

    const ltv = ltvPct / 100
    const loan = price * ltv
    const down = price * (1 - ltv)
    const stampAcquisition = price * 0.008
    const stampLoan = loan * 0.006
    const imt = estimateImtRange(price, purpose)
    const extras = includeDeed ? deed + reg : 0
    const totalUpfrontEst = down + stampAcquisition + stampLoan + imt.mid + extras

    return { ltvPct, loan, down, stampAcquisition, stampLoan, imt, totalUpfrontEst }
  }, [priceStr, ltvStr, deedStr, registryStr, purpose, includeDeed])

  const eur = (n: number) =>
    '€' + (Math.round(n * 100) / 100).toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  const Switch = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="group inline-flex items-center gap-3 select-none"
    >
      <span className={cx('relative h-6 w-11 rounded-full transition-colors', checked ? 'bg-gradient-to-r from-cyan-500 to-fuchsia-500' : 'bg-slate-700')}>
        <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all', checked ? 'left-6' : 'left-0.5')} />
      </span>
      <span className="text-sm text-slate-300">{label}</span>
    </button>
  )

  return (
    <div className="relative p-6 rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-950">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base md:text-lg font-semibold text-cyan-300">Mini-simulador — IMT + LTV + custos</h3>
        <span className="text-[10px] text-slate-400">Estimativa simplificada</span>
      </div>

      {/* Inputs — 1 col (mobile), 2 col (md), 5 col (xl) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 items-end">
        <label className="grid gap-1">
          <span className="text-xs text-slate-400">Valor de aquisição (€)</span>
          <input
            type="text"
            inputMode="numeric"
            className="h-11 w-full border border-white/10 bg-slate-900 rounded-xl px-3 py-2 focus:ring-2 focus:ring-cyan-500"
            value={priceStr}
            onChange={(e) => setPriceStr(sanitizeNumeric(e.target.value))}
          />
        </label>

        <label className="grid gap-1">
          <span className="text-xs text-slate-400">LTV financiado</span>
          <input
            type="text"
            inputMode="numeric"
            className="h-11 w-full border border-white/10 bg-slate-900 rounded-xl px-3 py-2 focus:ring-2 focus:ring-cyan-500"
            value={ltvStr}
            onChange={(e) => setLtvStr(sanitizeNumeric(e.target.value, { clamp0to100: true }))}
          />
        </label>

        <label className="grid gap-1">
          <span className="text-xs text-slate-400">Finalidade</span>
          <select
            className="h-11 w-full border border-white/10 bg-slate-900 rounded-xl px-3 py-2 focus:ring-2 focus:ring-cyan-500"
            value={purpose}
            onChange={(e) => setPurpose((e.target.value as Purpose) || 'HPP')}
          >
            <option value="HPP">Habitação Própria Permanente (HPP)</option>
            <option value="SEC">Habitação Secundária</option>
          </select>
        </label>

        <label className={cx('grid gap-1', !includeDeed && 'opacity-50 pointer-events-none')}>
          <span className="text-xs text-slate-400">Escritura / Notário (€)</span>
          <input
            type="text"
            inputMode="numeric"
            className="h-11 w-full border border-white/10 bg-slate-900 rounded-xl px-3 py-2 focus:ring-2 focus:ring-cyan-500"
            value={deedStr}
            onChange={(e) => setDeedStr(sanitizeNumeric(e.target.value))}
          />
        </label>

        <label className={cx('grid gap-1', !includeDeed && 'opacity-50 pointer-events-none')}>
          <span className="text-xs text-slate-400">Registos (€)</span>
          <input
            type="text"
            inputMode="numeric"
            className="h-11 w-full border border-white/10 bg-slate-900 rounded-xl px-3 py-2 focus:ring-2 focus:ring-cyan-500"
            value={registryStr}
            onChange={(e) => setRegistryStr(sanitizeNumeric(e.target.value))}
          />
        </label>
      </div>

      <div className="mt-4">
        <Switch checked={includeDeed} onChange={setIncludeDeed} label="Incluir escritura/registos" />
      </div>

      {/* Resultados */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3">
        <div className="p-3 rounded-xl border border-white/10 bg-slate-950/60">
          <div className="text-[11px] text-slate-400">Montante financiado</div>
          <div className="text-base font-semibold mt-0.5">{eur(result.loan)}</div>
        </div>
        <div className="p-3 rounded-xl border border-white/10 bg-slate-950/60">
          <div className="text-[11px] text-slate-400">Entrada (down payment)</div>
          <div className="text-base font-semibold mt-0.5">
            {eur(result.down)} <span className="text-[10px] text-slate-500">({(100 - result.ltvPct).toFixed(0)}%)</span>
          </div>
        </div>
        <div className="p-3 rounded-xl border border-white/10 bg-slate-950/60">
          <div className="text-[11px] text-slate-400">IS aquisição (0,8%)</div>
          <div className="text-base font-semibold mt-0.5">{eur(result.stampAcquisition)}</div>
        </div>
        <div className="p-3 rounded-xl border border-white/10 bg-slate-950/60">
          <div className="text-[11px] text-slate-400">IS crédito (0,6%)</div>
          <div className="text-base font-semibold mt-0.5">{eur(result.stampLoan)}</div>
        </div>
        <div className="p-3 rounded-xl border border-white/10 bg-slate-950/60">
          <div className="text-[11px] text-slate-400">IMT (faixa estimada)</div>
          <div className="text-base font-semibold mt-0.5">
            {`${eur(result.imt.min)} – ${eur(result.imt.max)}`} <span className="text-[10px] text-slate-500">médio ~ {eur(result.imt.mid)}</span>
          </div>
        </div>
      </div>

      {/* Total */}
      <div className="mt-3 p-3 rounded-xl border border-white/10 bg-slate-950/60 flex items-center justify-between">
        <div className="text-[11px] text-slate-400">Total à entrada (estimado)</div>
        <div className="text-base font-semibold">{eur(result.totalUpfrontEst)}</div>
      </div>
    </div>
  )
}

/* ===================== SECÇÃO DEMO ===================== */
export default function DemoLead() {
  const themes: Array<{ title: string; tag: PlanTag }> = [
    { title: 'Mercado — 18 distritos + histórico exportável', tag: 'PRO' },
    { title: 'Relatórios white-label e dashboards partilhados', tag: 'AGÊNCIAS' },
  ]

  // impression dos cards
  useEffect(() => {
    themes.forEach((t) => track('feature_impression', { feature: t.title, plan: t.tag }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section
      id="demo"
      className="relative py-28 border-y border-white/10 bg-gradient-to-b from-slate-950 via-slate-900/60 to-slate-950 overflow-hidden scroll-mt-20"
    >
      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.2),transparent_60%),radial-gradient(circle_at_bottom_right,rgba(217,70,239,0.2),transparent_60%)]" />
      <div className="relative container-xl">
        {/* Título da secção */}
        <div className="text-center">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-3 bg-gradient-to-r from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent">
            Experimenta a REHAB em modo rápido
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto text-base md:text-lg">
            Faz uma simulação de aquisição com impostos, crédito e custos iniciais. Depois desbloqueia as versões completas de IMT, LTV, rentabilidade e mercado quando iniciares sessão.
          </p>
        </div>

        {/* Mini-simulador */}
        <div className="mt-10">
          <MiniStampSimulator />
        </div>

        {/* Grelha de previews (APENAS 2) */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-5 items-stretch">
          {themes.map((t) => (
            <LockedCard key={t.title} title={t.title} tag={t.tag} />
          ))}
        </div>
      </div>
    </section>
  )
}
