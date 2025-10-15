import React, { useMemo, useState } from 'react'
import RequireAuth from '@/components/RequireAuth'
import { PlanGate } from '@/components/PlanGate'
import { ToolLayout } from '@/components/ToolLayout'

type Purpose = 'permanente' | 'secundaria' | 'revenda'

type ImtBracket = {
  min: number
  max: number | null
  rate: number
  deduction: number
  label: string
}

type ImtResult = {
  imt: number
  effectiveRate: number
  stampDuty: number
  bracket: ImtBracket
  breakdown: ImtBracket[]
}

const NUMBER = new Intl.NumberFormat('pt-PT', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2,
})

const PCT = (n: number, digits = 2) => `${(n * 100).toFixed(digits)}%`

const DISTRICTS: Record<string, string[]> = {
  Aveiro: ['Aveiro', 'Ílhavo', 'Ovar', 'Santa Maria da Feira'],
  Braga: ['Braga', 'Guimarães', 'Barcelos', 'Vila Nova de Famalicão'],
  Coimbra: ['Coimbra', 'Figueira da Foz', 'Mealhada', 'Lousã'],
  Faro: ['Faro', 'Loulé', 'Portimão', 'Albufeira'],
  Lisboa: ['Lisboa', 'Cascais', 'Oeiras', 'Sintra'],
  Porto: ['Porto', 'Matosinhos', 'Vila Nova de Gaia', 'Maia'],
  Setúbal: ['Setúbal', 'Almada', 'Seixal', 'Palmela'],
  Viana: ['Viana do Castelo', 'Ponte de Lima', 'Monção'],
}

const PURPOSE_LABEL: Record<Purpose, string> = {
  permanente: 'Habitação própria e permanente',
  secundaria: 'Habitação secundária / arrendamento',
  revenda: 'Aquisição para revenda (regime especial)',
}

const IMT_TABLES: Record<Purpose, ImtBracket[]> = {
  permanente: [
    { min: 0, max: 97064, rate: 0, deduction: 0, label: 'Até 97 064 €' },
    { min: 97064, max: 132774, rate: 0.01, deduction: 970.64, label: '97 064 € – 132 774 €' },
    { min: 132774, max: 181034, rate: 0.02, deduction: 2228.68, label: '132 774 € – 181 034 €' },
    { min: 181034, max: 301688, rate: 0.05, deduction: 7087.28, label: '181 034 € – 301 688 €' },
    { min: 301688, max: 603289, rate: 0.07, deduction: 13259.44, label: '301 688 € – 603 289 €' },
    { min: 603289, max: null, rate: 0.06, deduction: 0, label: 'Acima de 603 289 €' },
  ],
  secundaria: [
    { min: 0, max: 97064, rate: 0.01, deduction: 0, label: 'Até 97 064 €' },
    { min: 97064, max: 132774, rate: 0.02, deduction: 970.64, label: '97 064 € – 132 774 €' },
    { min: 132774, max: 181034, rate: 0.05, deduction: 3887.21, label: '132 774 € – 181 034 €' },
    { min: 181034, max: 301688, rate: 0.07, deduction: 7087.28, label: '181 034 € – 301 688 €' },
    { min: 301688, max: 603289, rate: 0.08, deduction: 10101.21, label: '301 688 € – 603 289 €' },
    { min: 603289, max: null, rate: 0.075, deduction: 0, label: 'Acima de 603 289 €' },
  ],
  revenda: [
    { min: 0, max: null, rate: 0, deduction: 0, label: 'Isento ao abrigo do art. 7.º (Revenda)' },
  ],
}

function calculateImt(propertyValue: number, purpose: Purpose): ImtResult {
  const table = IMT_TABLES[purpose]
  const value = Math.max(propertyValue, 0)
  const defaultBracket = table[0]

  if (purpose === 'revenda') {
    return {
      imt: 0,
      effectiveRate: 0,
      stampDuty: value * 0.008,
      bracket: defaultBracket,
      breakdown: table,
    }
  }

  const bracket =
    table.find((b) => value >= b.min && (b.max === null || value <= b.max)) ?? defaultBracket
  const imt = Math.max(0, value * bracket.rate - bracket.deduction)
  const effectiveRate = value > 0 ? imt / value : 0

  return {
    imt,
    effectiveRate,
    stampDuty: value * 0.008,
    bracket,
    breakdown: table,
  }
}

export default function ImtTool() {
  const districtNames = Object.keys(DISTRICTS)
  const [district, setDistrict] = useState<string>(districtNames[0] ?? 'Lisboa')
  const [county, setCounty] = useState<string>(DISTRICTS[district]?.[0] ?? '')
  const [purpose, setPurpose] = useState<Purpose>('permanente')
  const [value, setValue] = useState<string>('250000')
  const [vpt, setVpt] = useState<string>('240000')
  const [municipalReduction, setMunicipalReduction] = useState<string>('0')
  const [applyAru, setApplyAru] = useState(false)

  const numericValue = Number(value) || 0
  const vptValue = Math.max(0, Number(vpt) || 0)
  const taxableBase = Math.max(numericValue, vptValue > 0 ? vptValue : numericValue)
  const baseSource =
    taxableBase === numericValue
      ? 'Preço de compra utilizado como base tributável.'
      : 'VPT superior ao preço — aplicado como base.'
  const baseSourceShort =
    taxableBase === numericValue ? 'Base definida pelo preço declarado' : 'Base ajustada ao VPT'
  const baseDiff =
    numericValue > 0 && vptValue > 0 ? Math.abs(numericValue - vptValue) : 0
  const municipalPct = Math.min(95, Math.max(0, Number(municipalReduction) || 0)) / 100
  const reductionMultiplier = Math.max(0, (applyAru ? 0.5 : 1) * (1 - municipalPct))
  const reductionTags: string[] = []
  if (applyAru) reductionTags.push('50% ARU')
  if (municipalPct > 0) reductionTags.push(`${Math.round(municipalPct * 100)}% redução municipal`)

  const counties = useMemo(() => DISTRICTS[district] ?? [], [district])
  const baseResult = useMemo(() => calculateImt(taxableBase, purpose), [taxableBase, purpose])
  const imtFinal = baseResult.imt * reductionMultiplier
  const imtSavings = baseResult.imt - imtFinal
  const effectiveFinal = taxableBase > 0 ? imtFinal / taxableBase : 0
  const stampDuty = baseResult.stampDuty
  const totalProvision = imtFinal + stampDuty
  const contributionTotal = totalProvision || 1
  const contributionData = [
    { id: 'imt', label: 'IMT', value: imtFinal, gradient: 'from-fuchsia-500 to-rose-500' },
    { id: 'selo', label: 'Imposto de selo', value: stampDuty, gradient: 'from-cyan-500 to-sky-500' },
  ]
  const priceVsVptTotal = Math.max(numericValue, vptValue) || 1
  const priceVsVptSegments = [
    {
      id: 'price',
      label: 'Preço',
      value: numericValue,
      color: 'from-cyan-500 to-sky-500',
      text: 'Preço declarado',
    },
    {
      id: 'vpt',
      label: 'VPT',
      value: vptValue,
      color: 'from-emerald-500 to-emerald-400',
      text: 'Valor patrimonial',
    },
  ].filter((seg) => seg.value > 0)
  const valueTiles = [
    {
      id: 'price',
      label: 'Preço de compra',
      value: numericValue,
      desc: 'Valor declarado na promessa/escritura.',
      gradient: 'from-cyan-500/15 to-sky-500/10',
    },
    {
      id: 'vpt',
      label: 'Valor patrimonial (VPT)',
      value: vptValue,
      desc: vptValue > 0 ? 'Consultado no Portal das Finanças.' : 'Adiciona o VPT para comparar bases.',
      gradient: 'from-emerald-500/15 to-emerald-400/10',
    },
    {
      id: 'base',
      label: 'Base tributável',
      value: taxableBase,
      desc: baseSourceShort,
      gradient: 'from-fuchsia-500/15 to-purple-500/10',
    },
  ]

  React.useEffect(() => {
    if (!counties.includes(county) && counties.length > 0) {
      setCounty(counties[0])
    }
  }, [district, counties, county])

  const highlights = [
    {
      id: 'base',
      label: 'Base tributável',
      value: NUMBER.format(taxableBase),
      hint: baseSource,
    },
    {
      id: 'imt',
      label: 'IMT a pagar',
      value: NUMBER.format(imtFinal),
      hint:
        reductionTags.length > 0
          ? `Com reduções: ${reductionTags.join(' + ')}`
          : baseResult.bracket.rate === 0
          ? 'Isento no escalão atual'
          : `Escalão: ${baseResult.bracket.label}`,
    },
    {
      id: 'total',
      label: 'Total de impostos',
      value: NUMBER.format(totalProvision),
      hint: `Inclui selo (${NUMBER.format(stampDuty)})`,
    },
  ]

  return (
    <RequireAuth>
      <PlanGate minPlan="starter">
        <ToolLayout
          title="IMT — cálculo PT"
          subtitle="Simula IMT e Imposto de Selo para imóveis urbanos. Consulta escalões, notas fiscais e próximos passos numa só vista."
          upgradeHint="No plano Pro podes comparar este imóvel com outros distritos, guardar cenários e receber alertas de atualização fiscal."
          actions={highlights.map((card) => (
            <div
              key={card.id}
              className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-4 shadow-[0_14px_40px_rgba(0,0,0,0.18)] backdrop-blur"
            >
              <div className="text-xs uppercase tracking-wide text-white/60">{card.label}</div>
              <div className="mt-2 text-2xl font-semibold text-white">{card.value}</div>
              <div className="mt-1 text-xs text-white/60">{card.hint}</div>
            </div>
          ))}
        >
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr),minmax(0,1fr)]">
            <section className="space-y-6 rounded-3xl border border-white/10 bg-white/[0.03] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.25)]">
              <header>
                <h2 className="text-lg font-semibold text-white">Definições do imóvel</h2>
                <p className="mt-1 text-sm text-white/60">
                  Ajusta os parâmetros e acompanha como a taxa marginal e a dedução variam por escalão.
                </p>
              </header>
              <div className="grid gap-4 lg:grid-cols-3">
                <Field label="Valor do imóvel (€)">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-base text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                  />
                </Field>
                <Field label="Finalidade">
                  <select
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value as Purpose)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-base text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                  >
                    <option value="permanente">Habitação própria e permanente</option>
                    <option value="secundaria">Habitação secundária / arrendamento</option>
                    <option value="revenda">Revenda (regime especial)</option>
                  </select>
                </Field>
                <Field label="Distrito">
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-base text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                  >
                    {districtNames.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Concelho">
                  <select
                    value={county}
                    onChange={(e) => setCounty(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-base text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                  >
                    {counties.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Valor patrimonial tributário (VPT) (€)">
                  <input
                    type="number"
                    min={0}
                    value={vpt}
                    onChange={(e) => setVpt(e.target.value)}
                    placeholder="Se disponível"
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-base text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                  />
                </Field>
                <Field label="Redução municipal (%)">
                  <input
                    type="number"
                    min={0}
                    max={95}
                    value={municipalReduction}
                    onChange={(e) => setMunicipalReduction(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-base text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/40"
                  />
                </Field>
                <div className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-4 text-sm text-white/70">
                  <label className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-3.5 w-3.5 items-center justify-center rounded border border-white/25 bg-slate-900">
                      <input
                        type="checkbox"
                        checked={applyAru}
                        onChange={(e) => setApplyAru(e.target.checked)}
                        className="h-2.5 w-2.5 rounded border-none bg-cyan-500 accent-cyan-500"
                      />
                    </span>
                    <span>
                      <span className="font-medium text-white">Imóvel em ARU (redução 50% de IMT)</span>
                      <span className="mt-1 block text-xs text-white/55">
                        Reabilitação urbana reconhecida pela câmara. Combina com reduções municipais.
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/10 px-5 py-4 text-xs text-cyan-100">
                Revenda pode estar isenta se o imóvel for vendido no prazo legal (3 anos). Mantém documentação de efeitos
                retroativos e declarações juntas à Autoridade Tributária.
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {valueTiles.map((tile) => (
                  <div
                    key={tile.id}
                    className={`rounded-2xl border border-white/10 bg-gradient-to-br ${tile.gradient} px-4 py-3 shadow-[0_12px_30px_rgba(15,23,42,0.25)]`}
                  >
                    <div className="text-[11px] uppercase tracking-wide text-white/65">{tile.label}</div>
                    <div className="mt-1 text-lg font-semibold text-white">
                      {tile.value > 0 ? NUMBER.format(tile.value) : '—'}
                    </div>
                    <div className="mt-1 text-xs text-white/60">{tile.desc}</div>
                  </div>
                ))}
              </div>

              {priceVsVptSegments.length > 0 && (
                <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.2fr),minmax(0,0.8fr)]">
                  <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_18px_50px_rgba(15,23,42,0.3)]">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <div className="text-xs uppercase tracking-wide text-white/60">Comparação Preço vs VPT</div>
                        <p className="mt-1 text-sm text-white/55">
                          Visualiza rapidamente qual dos valores está a definir a tua base tributável.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 text-[11px] text-white/60">
                        {priceVsVptSegments.map((seg) => (
                          <span
                            key={`legend-${seg.id}`}
                            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1"
                          >
                            <span className={`h-2 w-2 rounded-full bg-gradient-to-r ${seg.color}`} />
                            {seg.label}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-4 h-12 overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70">
                      <div className="flex h-full">
                        {priceVsVptSegments.map((seg) => (
                          <div
                            key={`segment-${seg.id}`}
                            className={`flex items-center justify-center bg-gradient-to-r ${seg.color}`}
                            style={{ width: `${Math.max(6, Math.round((seg.value / priceVsVptTotal) * 100))}%` }}
                          >
                            {seg.value / priceVsVptTotal > 0.22 && (
                              <span className="px-3 text-xs font-semibold text-white">
                                {seg.label}: {NUMBER.format(seg.value)}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                    {vptValue > 0 && (
                      <div className="mt-3 text-xs text-white/55">
                        Base atual: <strong className="text-white">{NUMBER.format(taxableBase)}</strong>. {baseDiff > 0 ? baseSourceShort : 'Preço e VPT coincidem.'}
                      </div>
                    )}
                  </div>
                  <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_18px_50px_rgba(15,23,42,0.3)]">
                    <h3 className="text-sm font-semibold text-white">Dicas para avaliar o preço</h3>
                    <ul className="mt-3 space-y-2 text-xs text-white/60">
                      <li>• Confere o VPT atualizado no Portal das Finanças antes da escritura.</li>
                      <li>• Se o preço for inferior ao VPT, prepara argumentos e documentação de avaliação.</li>
                      <li>• Em reabilitação, certifica-te que a câmara emitiu parecer para redução em ARU.</li>
                    </ul>
                  </div>
                </div>
              )}
            </section>

            <aside className="space-y-6">
              <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.25)]">
                <div className="text-xs uppercase tracking-wide text-white/60">Resumo da simulação</div>
                <div className="mt-3 text-3xl font-semibold text-white">{NUMBER.format(totalProvision)}</div>
                <div className="mt-1 text-sm text-white/60">Total a provisionar (IMT + Imposto de Selo).</div>

                <dl className="mt-5 space-y-3 text-sm text-white/75">
                  <Row
                    label="Base tributável"
                    value={NUMBER.format(taxableBase)}
                    hint={baseSource}
                  />
                  <Row
                    label="IMT bruto"
                    value={NUMBER.format(baseResult.imt)}
                    hint={baseResult.bracket.rate === 0 ? 'Isenção no escalão atual' : `Escalão: ${baseResult.bracket.label}`}
                  />
                  {imtSavings > 0.5 && (
                    <Row
                      label="Poupança aplicada"
                      value={`− ${NUMBER.format(imtSavings)}`}
                      hint={reductionTags.length ? reductionTags.join(' + ') : undefined}
                    />
                  )}
                  <Row label="IMT a pagar" value={NUMBER.format(imtFinal)} />
                  <Row label="Imposto de selo (0,8%)" value={NUMBER.format(stampDuty)} />
                  <Row
                    label="Taxa efetiva final"
                    value={PCT(effectiveFinal, 3)}
                    hint="Sobre a base tributável"
                  />
                  <Row label="Escalão aplicado" value={baseResult.bracket.label} />
                  <Row
                    label="Localização"
                    value={`${district} ▸ ${county}`}
                    hint="Confirma benefícios municipais antes do pagamento"
                  />
                </dl>

                {baseDiff > 0 && (
                  <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-xs text-white/60">
                    {vptValue > numericValue ? (
                      <>
                        O VPT é {NUMBER.format(baseDiff)} superior ao preço declarado. O IMT é calculado sobre o VPT.
                      </>
                    ) : (
                      <>
                        O preço de compra excede o VPT em {NUMBER.format(baseDiff)}. Mantém os documentos de avaliação atualizados.
                      </>
                    )}
                  </div>
                )}

                <div className="mt-6 space-y-3">
                  {contributionData.map((item) => {
                    const width = Math.max(8, Math.round((item.value / contributionTotal) * 100))
                    return (
                      <div key={item.id}>
                        <div className="flex items-center justify-between text-xs text-white/60">
                          <span>{item.label}</span>
                          <span className="font-semibold text-white">{NUMBER.format(item.value)}</span>
                        </div>
                        <div className="mt-1 h-2.5 rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${item.gradient} shadow-[0_0_15px_rgba(236,72,153,0.35)]`}
                            style={{ width: `${Math.min(100, width)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/75">
                <h3 className="text-sm font-semibold text-white">Checklist antes da escritura</h3>
                <ul className="mt-3 space-y-2">
                  <li>• Confirma o enquadramento da finalidade no contrato-promessa (CP sinaliza “própria permanente”).</li>
                  <li>• Verifica se existem isenções municipais (p.ex. reabilitação urbana) e junta as certidões.</li>
                  <li>• Garante que o pagamento é feito com referência “Pagamento IMT” e guarda o comprovativo digital.</li>
                  <li>• Atualiza a simulação se o valor patrimonial divergir do preço — aplica-se o mais elevado.</li>
                </ul>
              </div>

              <div className="rounded-3xl border border-dashed border-fuchsia-500/40 bg-fuchsia-500/10 p-6 text-sm text-fuchsia-100">
                Quer comparar Lisboa vs. Porto e ver histórico de variações? No Pro tens relatório automático e alertas quando
                os escalões mudam. Ativa a pré-análise fiscal com um clique.
              </div>
            </aside>
          </div>

          <section className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 shadow-[0_20px_70px_rgba(0,0,0,0.2)]">
            <h3 className="text-base font-semibold text-white">Escalões do IMT — {PURPOSE_LABEL[purpose]}</h3>
            <p className="mt-1 text-sm text-white/60">
              Consulta a taxa marginal e a dedução aplicável. O item marcado corresponde ao cenário atual.
            </p>
            <div className="mt-5 overflow-hidden rounded-2xl border border-white/10">
              <table className="min-w-full divide-y divide-white/10 text-sm">
                <thead className="bg-white/5 text-left text-xs uppercase tracking-wide text-white/60">
                  <tr>
                    <th className="px-4 py-3">Intervalo</th>
                    <th className="px-4 py-3">Taxa marginal</th>
                    <th className="px-4 py-3">Dedução</th>
                    <th className="px-4 py-3">Aplicação</th>
                  </tr>
                </thead>
                <tbody>
                  {baseResult.breakdown.map((row) => {
                    const selected = row.label === baseResult.bracket.label
                    return (
                      <tr
                        key={row.label}
                        className={
                          selected
                            ? 'bg-gradient-to-r from-cyan-500/15 to-fuchsia-500/10 text-white'
                            : 'bg-slate-950/40 text-white/75'
                        }
                      >
                        <td className="px-4 py-3">{row.label}</td>
                        <td className="px-4 py-3">{row.rate === 0 ? '0%' : PCT(row.rate)}</td>
                        <td className="px-4 py-3">{NUMBER.format(row.deduction)}</td>
                        <td className="px-4 py-3 text-xs text-white/60">
                          {selected ? 'Escalão atual' : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/75">
              <h3 className="text-sm font-semibold text-white">Notas fiscais importantes</h3>
              <ul className="mt-3 space-y-2">
                <li>• IMT considera o maior entre valor patrimonial tributário (VPT) e preço de aquisição.</li>
                <li>• Isenção de revenda obriga a vender no prazo de 3 anos — caso contrário, liquidar IMT com juros.</li>
                <li>• Para habitação própria permanente, o IMT pago pode ser reembolsado se venderes e comprares nova casa em 2 anos.</li>
              </ul>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-sm text-white/75">
              <h3 className="text-sm font-semibold text-white">Próximos passos recomendados</h3>
              <ol className="mt-3 space-y-2 text-white/70">
                <li>1. Guardar PDF do comprovativo após pagamento (necessário para escritura).</li>
                <li>2. Partilhar este resumo com a banca/advogado para validação final.</li>
                <li>3. Se o imóvel for para arrendamento, registar IS adicional (0,8%) e calcular retabilidade com a ferramenta ROI.</li>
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
