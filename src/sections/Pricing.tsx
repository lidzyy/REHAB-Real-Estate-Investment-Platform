import { useState } from 'react'
import { eur, pct, cx } from '@/utils'

type Plan = {
  key: 'starter' | 'pro' | 'agencias'
  name: string
  monthly: number | null
  compareAtMonthly?: number | null
  yearly: number | null
  features: string[]
  cta: string
  highlight?: boolean
  comingSoon?: boolean
}

const MonthlyBlock = (p: Plan) => {
  if (p.monthly === null) return <span className="text-base">Sob consulta</span>
  if (!p.compareAtMonthly) return <span className="text-2xl font-bold whitespace-nowrap">{eur(p.monthly)}/mês</span>
  const discount = 1 - p.monthly / p.compareAtMonthly
  return (
    <div className="text-right shrink-0">
      <div className="text-xs line-through text-slate-400 whitespace-nowrap">{eur(p.compareAtMonthly)}/mês</div>
      <div className="flex items-center justify-end gap-2 flex-nowrap">
        <span className="text-2xl font-bold whitespace-nowrap">{eur(p.monthly)}/mês</span>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-400/20 whitespace-nowrap">-{pct(discount)}</span>
      </div>
    </div>
  )
}

const AnnualBlock = (p: Plan) => {
  if (p.yearly === null || p.monthly === null) return <span className="text-base">Sob consulta</span>
  const baseline = p.monthly * 12
  const discount = 1 - p.yearly / baseline
  const eqMonthly = p.yearly / 12
  return (
    <div className="text-right shrink-0">
      <div className="text-xs line-through text-slate-400 whitespace-nowrap">{eur(baseline)}/ano</div>
      <div className="flex items-center justify-end gap-2 flex-nowrap">
        <span className="text-2xl font-bold whitespace-nowrap">{eur(p.yearly)}/ano</span>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-400/20 whitespace-nowrap">-{pct(discount)}/ano</span>
      </div>
      <div className="text-[11px] text-slate-400 whitespace-nowrap">equiv. {eur(eqMonthly)}/mês</div>
    </div>
  )
}

export default function Pricing() {
  const [yearly, setYearly] = useState(true)
  const plans: Plan[] = [
    {
      key: 'starter',
      name: 'Starter',
      monthly: 49,
      compareAtMonthly: 69.99,
      yearly: 490,
      features: [
        'IMT + Imposto do Selo com reduções ARU/municipais',
        'Rentabilidade bruta/líquida com vacância e impostos',
        'Simulador LTV com margens até 80% e matriz de risco',
        'Exportações PDF essenciais',
        '100 créditos IA/mês',
      ],
      cta: 'Começar',
    },
    {
      key: 'pro',
      name: 'Pro',
      monthly: 99,
      compareAtMonthly: 129.99,
      yearly: 990,
      features: [
        'Tudo do Starter',
        'Mercado por distrito (18 regiões + histórico)',
        'Exportação CSV/Excel, relatórios Pro e partilha segura',
        'Copiloto IA com 500 créditos/mês',
        'Integrações base (Sheets, DocuSign) + suporte prioritário',
      ],
      cta: 'Assinar Pro',
      highlight: true,
    },
    {
      key: 'agencias',
      name: 'Agências',
      monthly: null,
      yearly: null,
      features: [
        'Tudo do Pro em white-label com a tua marca',
        'Dashboards multi-equipa, seats adicionais e permissões',
        'Integrações CRM/API, SSO e auditoria completa',
        'Onboarding dedicado, formação e SLAs alinhados',
      ],
      cta: 'Brevemente',
      comingSoon: true,
    },
  ]

  const renderPrice = (p: Plan) =>
    p.comingSoon
      ? <span className="text-base text-slate-400">Brevemente</span>
      : yearly
        ? <AnnualBlock {...p}/>
        : <MonthlyBlock {...p}/>

  const Badge = (p: Plan) => {
    if (p.comingSoon) {
      return (
        <div className="absolute -top-3 left-4 px-2 py-1 text-[10px] font-semibold tracking-wide rounded-full bg-gradient-to-r from-slate-200 to-slate-400 text-slate-900 shadow z-10">
          BREVEMENTE
        </div>
      )
    }
    if (p.highlight) {
      return (
        <div className="absolute -top-3 right-4 px-2 py-1 text-[10px] font-semibold tracking-wide rounded-full bg-gradient-to-r from-cyan-500 to-fuchsia-500 text-white shadow z-10">
          MAIS POPULAR
        </div>
      )
    }
    return null
  }

  return (
    <section id="planos" className="relative py-24 border-y border-white/10 bg-gradient-to-b from-slate-950 via-slate-900/60 to-slate-950 overflow-hidden scroll-mt-20">
      <div className="relative container-xl">
        <div className="flex flex-col items-center text-center">
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 bg-gradient-to-r from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent">Planos</h2>
          <p className="text-slate-400 max-w-2xl mx-auto">Sem fidelização. Pagamento via Stripe. Atualiza quando quiseres.</p>
          <div className="mt-6 flex items-center gap-2 rounded-full border border-white/10 px-2 py-1 bg-slate-900/50">
            <button onClick={() => setYearly(false)} className={cx('px-3 py-1 text-sm rounded-full', !yearly ? 'bg-white text-slate-900' : 'text-slate-300 hover:text-white')}>Mensal</button>
            <button onClick={() => setYearly(true)} className={cx('px-3 py-1 text-sm rounded-full', yearly ? 'bg-white text-slate-900' : 'text-slate-300 hover:text-white')}>Anual <span className="ml-1 text-xs text-emerald-300">(equiv. {eur((plans[1].yearly ?? 0) / 12)}/mês no Pro)</span></button>
          </div>
        </div>
        <div className="mt-12 grid md:grid-cols-3 gap-6">
          {plans.map((p) => (
            <div key={p.key} className={cx('relative p-8 rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-950 transition-transform duration-300 hover:scale-[1.02] hover:shadow-2xl overflow-visible', p.highlight && 'ring-2 ring-fuchsia-500/40')}>
              <Badge {...p} />
              <h3 className="font-semibold text-xl text-white">{p.name}</h3>
              <div className="mt-1">{renderPrice(p)}</div>
              <ul className="mt-5 space-y-2 text-sm text-slate-300">
                {p.features.map((f, idx) => (
                  <li key={idx} className="flex items-start gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-400" /><span>{f}</span></li>
                ))}
              </ul>
              {p.comingSoon ? (
                <span className="mt-8 inline-flex w-full cursor-not-allowed items-center justify-center rounded-xl border border-white/20 bg-white/[0.02] px-4 py-3 text-center text-sm font-medium text-slate-400">
                  Brevemente
                </span>
              ) : (
                <a href="/planos" className="mt-8 inline-block w-full text-center px-4 py-3 rounded-xl font-medium transition-transform duration-200 hover:scale-105 bg-gradient-to-r from-cyan-500 to-fuchsia-500 text-white hover:shadow-lg hover:shadow-fuchsia-500/30">{p.cta}</a>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
