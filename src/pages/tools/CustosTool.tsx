import React, { useMemo, useState } from 'react'
import RequireAuth from '@/components/RequireAuth'
import { PlanGate } from '@/components/PlanGate'
import { ToolLayout } from '@/components/ToolLayout'

type RegionKey = 'mainland' | 'madeira' | 'azores'
type BuyerType = 'individual' | 'company'
type CostCategory = 'taxes' | 'notary' | 'bank' | 'services'

type CostItem = {
  id: string
  label: string
  value: number
  category: CostCategory
  note?: string
}

const EURO = new Intl.NumberFormat('pt-PT', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2,
})

const REGION_CONFIG: Record<
  RegionKey,
  {
    label: string
    purchaseStampRate: number
    mortgageStampRate: number
    notaryBase: number
    notaryVariable: number
    registryAcquisition: number
    registryMortgage: number
  }
> = {
  mainland: {
    label: 'Continente',
    purchaseStampRate: 0.008,
    mortgageStampRate: 0.006,
    notaryBase: 380,
    notaryVariable: 0.00045,
    registryAcquisition: 250,
    registryMortgage: 225,
  },
  madeira: {
    label: 'Madeira',
    purchaseStampRate: 0.007,
    mortgageStampRate: 0.005,
    notaryBase: 360,
    notaryVariable: 0.0004,
    registryAcquisition: 230,
    registryMortgage: 210,
  },
  azores: {
    label: 'Açores',
    purchaseStampRate: 0.006,
    mortgageStampRate: 0.005,
    notaryBase: 350,
    notaryVariable: 0.00038,
    registryAcquisition: 220,
    registryMortgage: 205,
  },
}

const SERVICES = {
  energyCertificate: { label: 'Certificado energético', value: 150 },
  cadernetaPredial: { label: 'Caderneta predial atualizada', value: 15 },
  registryExtract: { label: 'Certidão permanente (registo predial)', value: 20 },
  taxClearance: { label: 'Declaração dívida zero (Finanças)', value: 10 },
  translation: { label: 'Tradução juramentada / procuração', value: 120 },
}

const TIMELINE = [
  {
    id: 'reserva',
    title: 'Reserva / sinal',
    description:
      'Entrega inicial para reservar o imóvel e bloquear condições. Habitualmente 5%–10% do preço total.',
  },
  {
    id: 'cpcv',
    title: 'Contrato-promessa (CPCV)',
    description:
      'Formaliza prazos, penalizações e documentação. Emissão de certidões, certificado energético e verificação jurídica.',
  },
  {
    id: 'banco',
    title: 'Processo bancário',
    description:
      'Avaliação do imóvel, comissão de dossier e imposto de selo sobre o empréstimo. Preparação da minuta de mútuo.',
  },
  {
    id: 'escritura',
    title: 'Escritura e registos',
    description:
      'Pagamento do imposto de selo da compra, honorários do notário e registos definitivos na conservatória.',
  },
]

export default function CustosTool() {
  const [region, setRegion] = useState<RegionKey>('mainland')
  const [buyerType, setBuyerType] = useState<BuyerType>('individual')
  const [isFirstHome, setIsFirstHome] = useState(true)
  const [propertyValueInput, setPropertyValueInput] = useState('250000')
  const [loanPercent, setLoanPercent] = useState(80)
  const [reservationPercent, setReservationPercent] = useState(10)
  const [includeEnergyCertificate, setIncludeEnergyCertificate] = useState(true)
  const [includeCaderneta, setIncludeCaderneta] = useState(true)
  const [includeRegistryExtract, setIncludeRegistryExtract] = useState(true)
  const [includeTaxClearance, setIncludeTaxClearance] = useState(true)
  const [includeTranslation, setIncludeTranslation] = useState(false)

  const propertyValue = Math.max(0, Number(propertyValueInput.replace(/[^0-9.]/g, '')) || 0)
  const loanAmount = Math.round((propertyValue * loanPercent) / 100)
  const hasLoan = loanAmount > 0
  const reservationValue = propertyValue * (reservationPercent / 100)
  const regionConfig = REGION_CONFIG[region]

  const costs = useMemo<CostItem[]>(() => {
    const items: CostItem[] = []

    const purchaseStamp = propertyValue * regionConfig.purchaseStampRate
    const mortgageStamp = hasLoan ? loanAmount * regionConfig.mortgageStampRate : 0

    items.push({
      id: 'stamp-purchase',
      label: 'Imposto de selo (compra)',
      value: purchaseStamp,
      category: 'taxes',
      note: `${(regionConfig.purchaseStampRate * 100).toFixed(1)}% sobre ${EURO.format(propertyValue)}.`,
    })

    if (mortgageStamp > 0) {
      items.push({
        id: 'stamp-mortgage',
        label: 'Imposto de selo (mútuo)',
        value: mortgageStamp,
        category: 'taxes',
        note: `${(regionConfig.mortgageStampRate * 100).toFixed(1)}% sobre ${EURO.format(loanAmount)}.`,
      })
    }

    const firstHomeDiscount = isFirstHome ? 50 : 0
    const companySurcharge = buyerType === 'company' ? 75 : 0
    const notaryFees =
      regionConfig.notaryBase + propertyValue * regionConfig.notaryVariable - firstHomeDiscount + companySurcharge

    items.push({
      id: 'notary-fees',
      label: 'Honorários notariais',
      value: notaryFees,
      category: 'notary',
      note: 'Inclui minuta, leitura, testemunhas e reconhecimento de assinaturas.',
    })

    items.push({
      id: 'registry-acquisition',
      label: 'Registo de aquisição',
      value: regionConfig.registryAcquisition,
      category: 'notary',
      note: 'Conservatória do registo predial – atualização da titularidade.',
    })

    if (hasLoan) {
      items.push({
        id: 'registry-mortgage',
        label: 'Registo de hipoteca',
        value: regionConfig.registryMortgage,
        category: 'notary',
        note: 'Registo da garantia a favor do banco.',
      })
    }

    if (hasLoan) {
      const appraisal = Math.max(220, Math.min(550, propertyValue * 0.0008))
      const dossier = buyerType === 'company' ? 850 : 650
      const bankSupport = 95

      items.push(
        {
          id: 'bank-appraisal',
          label: 'Avaliação bancária',
          value: appraisal,
          category: 'bank',
          note: 'Relatório técnico usado pelo banco para validar o imóvel.',
        },
        {
          id: 'bank-dossier',
          label: 'Comissão de dossier',
          value: dossier,
          category: 'bank',
          note: 'Análise de risco, produção de contratos e formalização do mútuo.',
        },
        {
          id: 'bank-support',
          label: 'Acompanhamento do banco',
          value: bankSupport,
          category: 'bank',
          note: 'Equipa do banco na escritura e registo da hipoteca.',
        },
      )
    }

    const serviceToggles: Array<[boolean, CostItem]> = [
      [
        includeEnergyCertificate,
        {
          id: 'service-energy',
          label: SERVICES.energyCertificate.label,
          value: SERVICES.energyCertificate.value,
          category: 'services',
          note: 'Obrigatório para vender ou arrendar – válido por 10 anos.',
        },
      ],
      [
        includeCaderneta,
        {
          id: 'service-caderneta',
          label: SERVICES.cadernetaPredial.label,
          value: SERVICES.cadernetaPredial.value,
          category: 'services',
          note: 'Pedido no Portal das Finanças (documento digital).',
        },
      ],
      [
        includeRegistryExtract,
        {
          id: 'service-registry',
          label: SERVICES.registryExtract.label,
          value: SERVICES.registryExtract.value,
          category: 'services',
          note: 'Certidão permanente válida por 6 meses.',
        },
      ],
      [
        includeTaxClearance,
        {
          id: 'service-tax',
          label: SERVICES.taxClearance.label,
          value: SERVICES.taxClearance.value,
          category: 'services',
          note: 'Comprova inexistência de dívidas fiscais para a escritura.',
        },
      ],
      [
        includeTranslation,
        {
          id: 'service-translation',
          label: SERVICES.translation.label,
          value: SERVICES.translation.value,
          category: 'services',
          note: 'Necessário se alguma das partes assinar em idioma estrangeiro.',
        },
      ],
    ]

    serviceToggles.forEach(([enabled, item]) => {
      if (enabled) items.push(item)
    })

    return items
  }, [
    propertyValue,
    regionConfig,
    hasLoan,
    loanAmount,
    isFirstHome,
    buyerType,
    includeEnergyCertificate,
    includeCaderneta,
    includeRegistryExtract,
    includeTaxClearance,
    includeTranslation,
  ])

  const totals = useMemo(() => {
    const sumBy = (category: CostCategory) =>
      costs.filter((item) => item.category === category).reduce((acc, curr) => acc + curr.value, 0)
    const taxes = sumBy('taxes')
    const notary = sumBy('notary')
    const bank = sumBy('bank')
    const services = sumBy('services')
    const total = taxes + notary + bank + services
    const recommendedBuffer = total * 0.1
    return { taxes, notary, bank, services, total, recommendedBuffer }
  }, [costs])

  const highlightCards = [
    {
      id: 'total',
      label: 'Total custos de escritura',
      value: totals.total,
      description: 'Imposto de selo, notário, registos, banco e serviços selecionados.',
    },
    {
      id: 'taxes',
      label: 'Imposto de selo total',
      value: totals.taxes,
      description: 'Taxa sobre o valor da compra e, quando existe financiamento, sobre o mútuo.',
    },
    {
      id: 'notary',
      label: 'Notário & registos',
      value: totals.notary,
      description: 'Honorários do cartório e custos de registo na conservatória.',
    },
    {
      id: 'bank',
      label: 'Custos bancários',
      value: totals.bank,
      description: hasLoan
        ? 'Avaliação do imóvel, comissão de dossier e apoio do banco na escritura.'
        : 'Sem financiamento associado – não existem custos bancários.',
    },
  ]

  const breakdownCategories: Array<{ id: CostCategory; title: string; description: string }> = [
    {
      id: 'taxes',
      title: 'Impostos',
      description: 'Pagos ao Estado no momento da escritura.',
    },
    {
      id: 'notary',
      title: 'Cartório e registos',
      description: 'Honorários do notário, conservatória e documentação obrigatória.',
    },
    {
      id: 'bank',
      title: 'Banco / financiamento',
      description: 'Custos associados ao crédito habitação e serviços do banco.',
    },
    {
      id: 'services',
      title: 'Serviços complementares',
      description: 'Documentos e certificações adicionais para fechar o processo.',
    },
  ]

  return (
    <RequireAuth>
      <PlanGate minPlan="pro">
        <ToolLayout
          title="Custos de escritura, imposto de selo & registos"
          subtitle="Planeia o cashflow da escritura com uma estimativa completa dos impostos, emolumentos notariais, registos e serviços adicionais para fechar a compra."
          actions={highlightCards.map((card) => (
            <div
              key={card.id}
              className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.05] px-5 py-5 text-sm text-white shadow-[0_18px_48px_rgba(0,0,0,0.22)] backdrop-blur"
            >
              <div className="text-[11px] uppercase tracking-wide text-white/60">{card.label}</div>
              <div className="mt-2 text-3xl font-semibold text-white">{EURO.format(card.value)}</div>
              <p className="mt-3 text-xs text-white/65">{card.description}</p>
            </div>
          ))}
        >
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr),minmax(0,0.8fr)]">
            <section className="space-y-6 rounded-3xl border border-white/10 bg-white/[0.03] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.22)]">
              <header>
                <h2 className="text-lg font-semibold text-white">Parâmetros da escritura</h2>
                <p className="mt-2 text-sm text-white/65">
                  Ajusta os valores para obter a estimativa. Todos os cálculos são atualizados automaticamente para refletir o cenário
                  selecionado.
                </p>
              </header>

              <div className="grid gap-5 md:grid-cols-2">
                <label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-white/60">
                  Região
                  <select
                    value={region}
                    onChange={(event) => setRegion(event.target.value as RegionKey)}
                    className="rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                  >
                    <option value="mainland" className="bg-slate-900 text-white">
                      Continente
                    </option>
                    <option value="madeira" className="bg-slate-900 text-white">
                      Madeira
                    </option>
                    <option value="azores" className="bg-slate-900 text-white">
                      Açores
                    </option>
                  </select>
                </label>

                <label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-white/60">
                  Tipo de adquirente
                  <div className="flex gap-2">
                    {(['individual', 'company'] as BuyerType[]).map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setBuyerType(value)}
                        className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                          buyerType === value
                            ? 'border-cyan-400/60 bg-cyan-500/20 text-white'
                            : 'border-white/15 bg-white/[0.05] text-white/70 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {value === 'individual' ? 'Particular' : 'Empresa'}
                      </button>
                    ))}
                  </div>
                </label>

                <label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-white/60">
                  Valor do imóvel
                  <input
                    type="number"
                    min={0}
                    value={propertyValueInput}
                    onChange={(event) => setPropertyValueInput(event.target.value)}
                    className="rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                  />
                  <span className="text-[11px] text-white/50">Valor declarado em escritura / CPCV.</span>
                </label>

                <label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-white/60">
                  Percentagem financiada ({loanPercent}%)
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={loanPercent}
                    onChange={(event) => setLoanPercent(Number(event.target.value))}
                    className="accent-fuchsia-400"
                  />
                  <span className="text-[11px] text-white/50">
                    Valor estimado do empréstimo: <strong className="text-white">{EURO.format(loanAmount)}</strong>
                  </span>
                </label>

                <label className="flex items-center gap-2 text-sm text-white/70 md:col-span-2">
                  <input
                    type="checkbox"
                    checked={isFirstHome}
                    onChange={(event) => setIsFirstHome(event.target.checked)}
                    className="h-4 w-4 rounded border-white/25 bg-transparent text-cyan-500 focus:ring-cyan-400"
                  />
                  Habitação própria e permanente – aplica reduções de emolumentos quando possível.
                </label>

                <label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-white/60 md:col-span-2">
                  Percentagem sinal / CPCV ({reservationPercent}%)
                  <input
                    type="range"
                    min={5}
                    max={30}
                    step={1}
                    value={reservationPercent}
                    onChange={(event) => setReservationPercent(Number(event.target.value))}
                    className="accent-emerald-400"
                  />
                  <span className="text-[11px] text-white/50">
                    Montante previsto para o sinal: <strong className="text-white">{EURO.format(reservationValue)}</strong>
                  </span>
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-white/70">
                  <strong className="block text-white/80">Serviços adicionais</strong>
                  <div className="mt-3 space-y-2">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeEnergyCertificate}
                        onChange={(event) => setIncludeEnergyCertificate(event.target.checked)}
                        className="h-4 w-4 rounded border-white/25 bg-transparent text-cyan-500 focus:ring-cyan-400"
                      />
                      Certificado energético ({EURO.format(SERVICES.energyCertificate.value)})
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeCaderneta}
                        onChange={(event) => setIncludeCaderneta(event.target.checked)}
                        className="h-4 w-4 rounded border-white/25 bg-transparent text-cyan-500 focus:ring-cyan-400"
                      />
                      Caderneta predial ({EURO.format(SERVICES.cadernetaPredial.value)})
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeRegistryExtract}
                        onChange={(event) => setIncludeRegistryExtract(event.target.checked)}
                        className="h-4 w-4 rounded border-white/25 bg-transparent text-cyan-500 focus:ring-cyan-400"
                      />
                      Certidão permanente ({EURO.format(SERVICES.registryExtract.value)})
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeTaxClearance}
                        onChange={(event) => setIncludeTaxClearance(event.target.checked)}
                        className="h-4 w-4 rounded border-white/25 bg-transparent text-cyan-500 focus:ring-cyan-400"
                      />
                      Declaração dívida zero ({EURO.format(SERVICES.taxClearance.value)})
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeTranslation}
                        onChange={(event) => setIncludeTranslation(event.target.checked)}
                        className="h-4 w-4 rounded border-white/25 bg-transparent text-cyan-500 focus:ring-cyan-400"
                      />
                      Tradução juramentada ({EURO.format(SERVICES.translation.value)})
                    </label>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-white/70">
                  <strong className="block text-white/80">Alertas rápidos</strong>
                  <ul className="mt-3 space-y-1.5">
                    <li>• Confirma com o notário o valor final – pode ajustar consoante procurações ou número de intervenientes.</li>
                    <li>• Em operações com crédito, valida se o banco exige seguro multi-riscos ou vida na data da escritura.</li>
                    <li>• Para empresas, reserva +75 € para reconhecimentos adicionais e certidões comerciais.</li>
                    <li>• Lembra-te de liquidar IMT (quando devido) até ao dia útil anterior à escritura.</li>
                  </ul>
                </div>
              </div>
            </section>

            <aside className="space-y-6">
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/80 shadow-[0_24px_80px_rgba(0,0,0,0.25)]">
                <h3 className="text-sm font-semibold text-white">Distribuição dos custos</h3>
                <p className="mt-2 text-xs text-white/65">
                  Reserva uma almofada adicional de {EURO.format(totals.recommendedBuffer)} para imprevistos. Abaixo encontras o
                  detalhe por bloco de custos.
                </p>
                <ul className="mt-4 space-y-3 text-xs text-white/70">
                  {breakdownCategories.map((category) => {
                    const lineItems = costs.filter((item) => item.category === category.id)
                    const subtotal = lineItems.reduce((acc, curr) => acc + curr.value, 0)
                    if (subtotal <= 0) return null
                    return (
                      <li key={category.id} className="rounded-2xl border border-white/10 bg-white/[0.05] p-4">
                        <div className="flex items-center justify-between text-[11px] uppercase tracking-wide text-white/55">
                          <span>{category.title}</span>
                          <span>{EURO.format(subtotal)}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-white/50">{category.description}</p>
                        <div className="mt-3 space-y-1.5">
                          {lineItems.map((item) => (
                            <div key={item.id} className="flex items-center justify-between text-white/75">
                              <span>{item.label}</span>
                              <span className="text-white">{EURO.format(item.value)}</span>
                            </div>
                          ))}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/80 shadow-[0_18px_48px_rgba(0,0,0,0.18)]">
                <h3 className="text-sm font-semibold text-white">Checklist documental</h3>
                <ul className="mt-3 space-y-1.5 text-xs text-white/65">
                  <li>• Certidão permanente atualizada (menos de 6 meses).</li>
                  <li>• Caderneta predial e comprovativo IMI em dia.</li>
                  <li>• Licença de utilização ou certificado de isenção.</li>
                  <li>• Certificado energético válido e ficheiros complementares.</li>
                  <li>• Minuta de mútuo enviada e validada pelo notário.</li>
                  <li>• Comprovativo de pagamento do imposto de selo (compra e mútuo).</li>
                  <li>• Documentos de identificação das partes e estado civil atualizado.</li>
                </ul>
              </div>
            </aside>
          </div>

          <section className="mt-10 space-y-6 rounded-3xl border border-white/10 bg-white/[0.03] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.25)]">
            <header>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-white/60">Quando pagar cada parcela?</h3>
              <h2 className="mt-1 text-lg font-semibold text-white">Linha temporal da escritura</h2>
              <p className="mt-2 text-sm text-white/65">
                Planeia o cashflow: sinal na reserva/CPCV, custos bancários antes da escritura e impostos no próprio dia. Mantém um
                fundo de segurança para despesa inesperada.
              </p>
            </header>
            <div className="grid gap-4 md:grid-cols-2">
              {TIMELINE.map((step, index) => (
                <div
                  key={step.id}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-sm text-white/75"
                >
                  <div className="flex items-center justify-between text-xs uppercase tracking-wide text-white/55">
                    <span>Fase {index + 1}</span>
                    {step.id === 'reserva' && (
                      <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-50">
                        Sinal {EURO.format(reservationValue)}
                      </span>
                    )}
                    {step.id === 'banco' && hasLoan && (
                      <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 text-[10px] text-cyan-50">
                        Banco {EURO.format(totals.bank)}
                      </span>
                    )}
                    {step.id === 'escritura' && (
                      <span className="rounded-full border border-fuchsia-400/40 bg-fuchsia-500/15 px-2 py-0.5 text-[10px] text-fuchsia-50">
                        Escritura {EURO.format(totals.total)}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-white">{step.title}</h3>
                  <p className="mt-2 text-xs text-white/65">{step.description}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/80 shadow-[0_18px_48px_rgba(0,0,0,0.18)]">
              <h3 className="text-sm font-semibold text-white">Resumo financeiro</h3>
              <ul className="mt-3 space-y-1.5 text-xs text-white/65">
                <li>
                  • Reserva / sinal: <strong className="text-white">{EURO.format(reservationValue)}</strong> ({reservationPercent}%
                  do preço).
                </li>
                <li>• Custos totais de escritura: {EURO.format(totals.total)}.</li>
                {hasLoan ? (
                  <li>• Imposto de selo do crédito: {EURO.format(loanAmount * regionConfig.mortgageStampRate)}.</li>
                ) : (
                  <li>• Sem mútuo – não existe imposto de selo sobre o empréstimo.</li>
                )}
                <li>• Recomenda-se reserva adicional de {EURO.format(totals.recommendedBuffer)} (10%) para imprevistos.</li>
              </ul>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/80 shadow-[0_18px_48px_rgba(0,0,0,0.18)]">
              <h3 className="text-sm font-semibold text-white">Boas práticas</h3>
              <ul className="mt-3 space-y-1.5 text-xs text-white/65">
                <li>• Valida as minutas com o notário no mínimo 48h antes da assinatura.</li>
                <li>• Garante que o comprovativo de pagamento do imposto de selo está impresso para a escritura.</li>
                <li>• Empresas: agenda com antecedência a emissão de novas certidões comerciais (datadas de menos de 3 meses).</li>
                <li>• Se compras para arrendamento, atualiza a autorresponsabilização do IMI junto das Finanças após a escritura.</li>
                <li>• Guarda digitalmente todos os comprovativos para facilitar a declaração de IRS/IRC.</li>
              </ul>
            </div>
          </section>

          <footer className="mt-10 rounded-3xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-4 text-xs text-white/55">
            Os valores apresentados são estimativas médias. Confirma sempre junto do notário, conservatória e banco os montantes
            definitivos antes da marcação da escritura.
          </footer>
        </ToolLayout>
      </PlanGate>
    </RequireAuth>
  )
}

