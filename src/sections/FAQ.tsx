// src/sections/FAQ.tsx
import { useMemo, useState } from 'react'
import { cx } from '@/utils'

type QA = { id: string; q: string; a: string }

const baseFaqs = [
  { q: 'O que é a Rehab?', a: 'A Rehab é uma plataforma de ferramentas operacionais focada no imobiliário português. Reúne simuladores de IMT/IS, LTV, rentabilidade e dados de mercado para que tomes decisões rápidas e defensáveis.' },
  { q: 'A Rehab substitui o trabalho de uma agência imobiliária?', a: 'Não. A Rehab não atua como agência. É um complemento estratégico que reforça o trabalho de consultores e equipas comerciais, fornecendo análises consistentes, relatórios partilháveis e processos otimizados.' },
  { q: 'Que tipo de ferramentas estão disponíveis?', a: 'Disponibilizamos simuladores oficiais de IMT e imposto do selo, análise de rentabilidade bruta/líquida, avaliação de LTV e risco de crédito, dashboards de mercado por distrito e automações suportadas por IA.' },
  { q: 'A Rehab é aplicável a que tipo de investimento?', a: 'As ferramentas foram desenhadas para reabilitação e revenda, arrendamento de curta e longa duração, aquisição para habitação própria, carteiras de investidores e equipas de agência que precisam de estudo rápido para clientes.' },
  { q: 'A Rehab garante rentabilidade nos investimentos?', a: 'Não. O mercado imobiliário depende de fatores externos e nenhuma ferramenta garante resultados. A Rehab fornece dados, modelos e metodologias que reduzem a margem de erro e tornam as projeções mais transparentes.' },
  { q: 'Existem condições específicas para agências imobiliárias?', a: 'Sim. O plano Agências inclui white-label, gestão multi-equipa, partilha com clientes, integrações CRM/API, SSO e acompanhamento dedicado para franchisings ou equipas em escala.' },
]

const slug = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '')

function BigNumber({ n }: { n: number }) {
  return (
    <span
      className="select-none text-3xl md:text-4xl font-black leading-none bg-gradient-to-br from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent drop-shadow"
      aria-hidden="true"
    >
      {String(n).padStart(2, '0')}
    </span>
  )
}

function Chevron({ open }: { open: boolean }) {
  return (
    <span
      className={cx(
        'inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-slate-800/60 transition-transform',
        open && 'rotate-180 shadow-[0_0_16px_rgba(56,189,248,0.35)] ring-1 ring-cyan-500/40'
      )}
      aria-hidden="true"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" className="opacity-80">
        <path fill="currentColor" d="M7 10l5 5 5-5H7z" />
      </svg>
    </span>
  )
}

function Row({
  index,
  qa,
  open,
  onToggle,
  idSuffix = '',
}: {
  index: number
  qa: QA
  open: boolean
  onToggle: (id: string) => void
  idSuffix?: string
}) {
  const domId = `faq-${qa.id}${idSuffix ? '-' + idSuffix : ''}`

  return (
    <div className="rounded-2xl overflow-hidden border border-white/10 bg-slate-900/75 backdrop-blur">
      {/* Header */}
      <button
        type="button"
        onClick={() => onToggle(qa.id)}
        aria-expanded={open}
        aria-controls={`faq-panel-${domId}`}
        id={`faq-header-${domId}`}
        className={cx(
          'w-full px-4 md:px-6 py-4 md:py-5',
          'flex items-center gap-4 md:gap-6',
          'hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500'
        )}
      >
        <BigNumber n={index + 1} />
        <div className="flex-1 min-w-0">
          <h3 className="text-base md:text-lg font-semibold text-slate-100">{qa.q}</h3>
          {/* traço removido */}
        </div>
        <Chevron open={open} />
      </button>

      {/* Painel colapsável (sem espaço morto) */}
      <div
        id={`faq-panel-${domId}`}
        role="region"
        aria-labelledby={`faq-header-${domId}`}
        className={cx(
          'grid transition-[grid-template-rows] duration-300 ease-out',
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="px-4 md:px-6 pb-5 md:pb-6 text-slate-300 leading-relaxed">
            {qa.a}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function FAQ() {
  const faqs: QA[] = useMemo(() => baseFaqs.map((f) => ({ ...f, id: slug(f.q) })), [])
  const [openId, setOpenId] = useState<string>('') // nenhum aberto por defeito
  const toggle = (id: string) => setOpenId((prev) => (prev === id ? '' : id))

  // duas colunas fixas (desktop) — pares/ímpares
  const left = faqs.filter((_, i) => i % 2 === 0)
  const right = faqs.filter((_, i) => i % 2 === 1)

  return (
    <section
      id="faq"
      className="relative py-28 border-t border-white/10 bg-gradient-to-b from-slate-950 via-slate-900/60 to-slate-950 scroll-mt-20"
    >
      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.18),transparent_60%),radial-gradient(circle_at_bottom_right,rgba(217,70,239,0.18),transparent_60%)]" />
      <div className="relative container-xl">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 to-fuchsia-400 bg-clip-text text-transparent">
            FAQ — perguntas frequentes
          </h2>
        </div>

        {/* Mobile: lista única (ordem 1..6) */}
        <div className="md:hidden space-y-5">
          {faqs.map((qa, i) => (
            <Row
              key={`m-${qa.id}`}
              idSuffix="m"
              index={i}
              qa={qa}
              open={openId === qa.id}
              onToggle={toggle}
            />
          ))}
        </div>

        {/* Desktop: duas colunas fixas (pares/ímpares) */}
        <div className="hidden md:flex gap-5">
          <div className="flex-1 space-y-5">
            {left.map((qa, i) => (
              <Row
                key={`dL-${qa.id}`}
                idSuffix="dL"
                index={i * 2} // numeração global correta
                qa={qa}
                open={openId === qa.id}
                onToggle={toggle}
              />
            ))}
          </div>
          <div className="flex-1 space-y-5">
            {right.map((qa, i) => (
              <Row
                key={`dR-${qa.id}`}
                idSuffix="dR"
                index={i * 2 + 1}
                qa={qa}
                open={openId === qa.id}
                onToggle={toggle}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
