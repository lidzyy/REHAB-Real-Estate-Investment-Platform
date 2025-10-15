import { cx } from '@/utils'

export default function Products() {
  const tools = [
    {
      title: 'Simulador IMT + Imposto do Selo',
      desc: 'Calcula escalões oficiais, reduções ARU/municipais e compara preço vs. VPT antes da escritura.',
      gradient: 'from-cyan-500/40 to-fuchsia-500/40',
      accent: 'text-cyan-200',
      plan: 'Incluído no Starter',
      href: '/ferramentas/imt',
    },
    {
      title: 'Simulador LTV & Margens',
      desc: 'Quantifica entrada, capital financiado, buffers até 80% e enquadramento de risco para cada banco.',
      gradient: 'from-emerald-500/35 to-cyan-500/35',
      accent: 'text-emerald-200',
      plan: 'Incluído no Starter',
      href: '/ferramentas/ltv',
    },
    {
      title: 'Rentabilidade Bruta → Líquida',
      desc: 'Modela vacância, custos, impostos e cashflow mensal. Exporta insights defensáveis para investidores.',
      gradient: 'from-fuchsia-500/35 to-rose-500/35',
      accent: 'text-fuchsia-200',
      plan: 'Incluído no Starter',
      href: '/ferramentas/roi',
    },
    {
      title: 'Cenários de Taxa (Euribor)',
      desc: 'Simula o impacto de diferentes cenários da Euribor na prestação e custos totais do teu crédito habitação.',
      gradient: 'from-violet-500/35 to-indigo-500/35',
      accent: 'text-violet-200',
      plan: 'Exclusivo Plano Pro',
      href: '/ferramentas/euribor',
    },
    {
      title: 'Mercado por Distrito',
      desc: 'Preço €/m², yield média e velocidade de venda em 18 distritos com histórico e exportação CSV/Excel.',
      gradient: 'from-indigo-500/35 to-sky-500/35',
      accent: 'text-sky-200',
      plan: 'Exclusivo Plano Pro',
      href: '/ferramentas/mercado',
    },
  ]

  return (
    <section id="ferramentas" className="relative py-28 border-y border-white/10 bg-gradient-to-b from-slate-950 via-slate-900/60 to-slate-950 overflow-hidden scroll-mt-20">
      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.2),transparent_60%),radial-gradient(circle_at_bottom_right,rgba(217,70,239,0.2),transparent_60%)]" />
      <div className="relative container-xl text-center">
        <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 bg-gradient-to-r from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent">
          Ferramentas chave para decisões imobiliárias
        </h2>
        <p className="text-slate-400 max-w-2xl mx-auto text-lg">
          Cada módulo foi construído a partir da realidade portuguesa — legislação, métricas de risco e dados de mercado — para que chegues à proposta ou decisão final sem depender de folhas soltas.
        </p>
        <div className="mt-16 grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {tools.map((t, i) => (
            <article
              key={i}
              className="group relative overflow-hidden p-10 rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-950 transition-all duration-500 hover:scale-105 hover:shadow-2xl"
            >
              <div className={cx('absolute inset-0 bg-gradient-to-br', t.gradient, 'opacity-0 group-hover:opacity-40 transition-opacity duration-700')} />
              <div className="relative z-10 text-left">
                <div className="flex items-center justify-between mb-4">
                  <div className={cx('h-1 w-14 rounded-full bg-gradient-to-r', t.gradient)} />
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-white/70">{t.plan}</span>
                </div>
                <h3 className={cx('font-semibold text-2xl mb-3', t.accent)}>{t.title}</h3>
                <p className="text-base text-slate-300 leading-relaxed mb-4">{t.desc}</p>
                <a href={t.href} className="inline-block mt-2 text-sm font-medium text-cyan-400 hover:text-fuchsia-400 transition-colors">
                  Abrir ferramenta →
                </a>
              </div>
              <div className="absolute inset-0 rounded-3xl border border-white/10 group-hover:border-cyan-400/40 transition-all duration-500" />
            </article>
          ))}
        </div>
        <div className="mt-20">
          <a href="#planos" className="inline-block px-10 py-5 rounded-2xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 text-white font-semibold text-lg shadow-xl shadow-fuchsia-500/20 transition-transform duration-300 hover:scale-110">
            Ver planos e preços
          </a>
        </div>
      </div>
    </section>
  )
}
