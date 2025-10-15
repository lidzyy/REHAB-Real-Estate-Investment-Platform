// src/pages/Plans.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPlans, checkoutComplete, type Plan, type PackId } from '@/lib/auth'
import { useAuth } from '@/components/AuthProvider'

/* ---------- Config ---------- */
const AUTO_REDIRECT_MS = 4000
type BillingCycle = 'monthly' | 'annual'

/* ---------- Pricing (alinhado com a landing) ---------- */
const PRICING = {
  starter: {
    monthly: { original: 69.99, current: 49.00, discountPct: 30, label: '€/mês' },
    annual:  { original: 588.00, current: 490.00, discountPct: 17, equivMonthly: 40.83, label: '€/ano' }
  },
  pro: {
    monthly: { original: 129.99, current: 99.00, discountPct: 24, label: '€/mês' },
    annual:  { original: 1188.00, current: 990.00, discountPct: 17, equivMonthly: 82.50, label: '€/ano' }
  }
} as const

/* ---------- Utils ---------- */
function isEmail(v: string) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.toLowerCase()) }
function pwdScore(p: string) {
  let s = 0
  if (p.length >= 12) s++
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++ // tem maiúsculas e minúsculas
  if (/[0-9]/.test(p)) s++
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(p)) s++
  return Math.min(s, 4)
}
function isStrongPassword(p: string) {
  if (p.length < 12 || p.length > 128) return false
  if (!/[a-z]/.test(p)) return false // minúscula
  if (!/[A-Z]/.test(p)) return false // maiúscula
  if (!/\d/.test(p)) return false // número
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(p)) return false // especial
  return true
}
function eur(n: number) { return `€${n.toFixed(2).replace('.', ',')}` }

/* ---------- Página ---------- */
export default function Plans() {
  const navigate = useNavigate()
  const { refresh } = useAuth()

  // planos
  const [plans, setPlans] = useState<Plan[]>([])
  const [loadingPlans, setLoadingPlans] = useState(true)
  const [selected, setSelected] = useState<PackId>('pro')

  // faturação
  const [billing, setBilling] = useState<BillingCycle>('monthly')

  // steps: 1 pack, 2 conta (pagamento no Stripe)
  const [step, setStep] = useState<1|2>(1)

  // conta
  const [email, setEmail] = useState('')
  const [pwd, setPwd] = useState('')
  const [pwd2, setPwd2] = useState('')
  const [nome, setNome] = useState('')
  const [nif, setNif] = useState('')

  // condições (final)
  const [agree, setAgree] = useState(true)

  // ui
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [modal, setModal] = useState<null | { type: 'success' | 'error'; message: string }>(null)
  const redirectTimer = useRef<number | null>(null)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const data = await getPlans()
        if (!mounted) return
        setPlans(data)
        const preferred = (data.find((p) => p.id === 'pro') ??
          data.find((p) => p.id === 'starter') ??
          data.find((p) => p.id !== 'agencias'))?.id as PackId | undefined
        setSelected(preferred ?? 'starter')
      } finally { if (mounted) setLoadingPlans(false) }
    })()
    return () => { mounted = false; if (redirectTimer.current) window.clearTimeout(redirectTimer.current) }
  }, [])

  const selPlan = useMemo(() => plans.find(p => p.id === selected), [plans, selected])
  const isAgency = selPlan?.id === 'agencias'
  const planName = selPlan?.name ?? (selected === 'pro' ? 'Pro' : selected === 'agencias' ? 'Agências' : 'Starter')

  const pricePill = useMemo(() => {
    if (isAgency) return 'Brevemente'
    if (selected === 'starter') {
      return billing === 'monthly'
        ? `${eur(PRICING.starter.monthly.current)}/mês`
        : `${eur(PRICING.starter.annual.current)}/ano (${eur(PRICING.starter.annual.equivMonthly)}/mês)`
    }
    if (selected === 'pro') {
      return billing === 'monthly'
        ? `${eur(PRICING.pro.monthly.current)}/mês`
        : `${eur(PRICING.pro.annual.current)}/ano (${eur(PRICING.pro.annual.equivMonthly)}/mês)`
    }
    return ''
  }, [billing, selected, isAgency])

  const features = selPlan?.features ?? []

  // Validadores
  const emailInvalid = !!email && !isEmail(email)
  const pwdInvalid = !!pwd && !isStrongPassword(pwd)
  const pwd2Invalid = !!pwd2 && pwd2 !== pwd
  const contaOk = isEmail(email) && isStrongPassword(pwd) && pwd === pwd2
  const agreeInvalid = !agree

  useEffect(() => { if (step === 1 && selected) setStep(2) }, [selected, step])

  const pwdStrength = useMemo(() => pwdScore(pwd), [pwd])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!contaOk) {
      setStep(2)
      setError('A password deve ter pelo menos 12 caracteres, incluindo maiúsculas, minúsculas, números e símbolos, e coincidir na confirmação.')
      return
    }
    if (!agree) { setError('Aceita os termos e política de privacidade.'); return }

    if (isAgency) {
      setModal({ type: 'success', message: 'Pedido enviado. O plano Agências é sob orçamento — vamos contactar.' })
      redirectTimer.current = window.setTimeout(() => navigate('/contacto'), AUTO_REDIRECT_MS)
      return
    }

    setSubmitting(true)
    try {
      await checkoutComplete(email, pwd, selected, { billing })
      await refresh() // garante que o contexto troca para o novo utilizador sem precisar de reload
      setModal({ type: 'success', message: 'Conta criada com sucesso. A redirecionar em 4s…' })
      redirectTimer.current = window.setTimeout(() => navigate('/'), AUTO_REDIRECT_MS)
    } catch (err: any) {
      setModal({ type: 'error', message: err?.message || 'Falha no checkout. Tenta novamente.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="relative overflow-hidden pt-6 pb-16 md:pt-8 md:pb-20">
      {/* fundo */}
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-30">
        <div className="absolute -top-40 -left-32 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="absolute -bottom-40 -right-32 h-[28rem] w-[28rem] rounded-full bg-fuchsia-500/20 blur-3xl" />
      </div>

      <div className="container-xl">
        {/* voltar */}
        <div className="mb-4 flex items-center justify-between">
          <a href="/" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-1.5 text-sm text-slate-200 hover:bg-white/5">
            <span className="text-lg">←</span> Voltar à REHAB
          </a>
        </div>

        {/* header + stepper */}
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-100">Subscreve um pack e cria a conta</h1>
          <p className="mt-2 text-slate-400">Seleciona o teu plano e cria a conta. O pagamento será processado de forma segura pelo Stripe.</p>
          <Stepper current={step} steps={isAgency ? ['Selecionar pack', 'Criar conta'] : ['Selecionar pack', 'Criar conta']} />
        </header>

        {/* Toggle de faturação */}
        <div className="mt-6 flex justify-center">
          <BillingToggle value={billing} onChange={setBilling} />
        </div>

        {/* PACKS */}
        <div className="mt-4">
          {loadingPlans ? (
            <div className="grid gap-5 md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-56 rounded-2xl border border-white/10 bg-white/5 animate-pulse" />)}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-3">
              {plans.map((p) => (
                <PlanCard
                  key={p.id}
                  plan={p}
                  selected={selected === p.id}
                  recommended={p.id === 'pro'}
                  billing={billing}
                  onSelect={() => {
                    if (p.id !== 'agencias') setSelected(p.id)
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* FORM */}
        <div className="mt-8">
          <div className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.35)] backdrop-blur">
            {/* topo form */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="rounded-full border border-white/10 bg-slate-900/60 px-3 py-1 text-[11px] text-slate-300">
                  Passo {step} de 2
                </span>
                <span className="rounded-full bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-3 py-1 text-[11px] font-semibold text-white shadow-[0_8px_24px_rgba(0,0,0,0.25)]">
                  Plano: {planName} • {pricePill}
                </span>
              </div>
              {features.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {features.slice(0, 3).map((f) => (
                    <span key={f} className="rounded-md border border-white/10 bg-slate-900/60 px-2 py-1 text-[10px] text-slate-300">{f}</span>
                  ))}
                </div>
              )}
            </div>

            {/* form */}
            <form onSubmit={onSubmit} className="space-y-6">
              {/* Acesso */}
              <Accordion title="Acesso" defaultOpen>
                <div className="space-y-4">
                  <InputText
                    label="Email"
                    placeholder="nome@empresa.pt"
                    value={email}
                    onChange={setEmail}
                    invalid={emailInvalid}
                    error="Formato de email inválido."
                    type="email"
                    autoComplete="email"
                  />
                  <div>
                  <InputText
                    label="Password"
                    placeholder="••••••••"
                    value={pwd}
                    onChange={setPwd}
                    invalid={pwdInvalid}
                    error="Mínimo 12 caracteres: maiúsculas, minúsculas, números e símbolos (!@#$%...)."
                    type="password"
                  />
                  <p className="mt-1 text-xs text-slate-400">Mínimo 12 caracteres com maiúsculas, minúsculas, números e símbolos.</p>
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/10">
                    <div className={[
                      'h-full transition-all',
                      pwdStrength === 0 && 'w-0 bg-rose-500',
                      pwdStrength === 1 && 'w-1/4 bg-rose-500',
                      pwdStrength === 2 && 'w-1/2 bg-amber-500',
                      pwdStrength === 3 && 'w-3/4 bg-lime-500',
                      pwdStrength === 4 && 'w-full bg-emerald-500',
                      ].join(' ')} />
                    </div>
                  </div>
                  <InputText
                    label="Confirmar"
                    placeholder="••••••••"
                    value={pwd2}
                    onChange={setPwd2}
                    invalid={pwd2Invalid}
                    error="Passwords não coincidem."
                    type="password"
                  />
                </div>
              </Accordion>

              {/* Faturação (opcional) */}
              <Accordion title="Faturação (opcional)">
                <div className="space-y-4">
                  <InputText label="Nome / Empresa" placeholder="Para fatura" value={nome} onChange={setNome} />
                  <InputText
                    label="NIF"
                    placeholder="9 dígitos"
                    value={nif}
                    onChange={(v)=>setNif(v.replace(/[^\d]/g,''))}
                    inputMode="numeric"
                    maxLength={9}
                  />
                </div>
              </Accordion>

              {/* Info sobre pagamento Stripe */}
              {!isAgency && (
                <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/10 to-fuchsia-500/10 p-4">
                  <div className="flex items-start gap-3">
                    <svg className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">Pagamento seguro via Stripe</h3>
                      <p className="mt-1 text-xs text-slate-300">
                        Após criares a conta, serás redirecionado para o Stripe para completar o pagamento de forma 100% segura.
                        Aceitamos todos os principais cartões de crédito e débito.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Condições (final, sem dropdown) */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className={['flex items-center gap-2 text-sm', agreeInvalid ? 'text-rose-300' : 'text-slate-300'].join(' ')}>
                  <input
                    type="checkbox" checked={agree} onChange={e=>setAgree(e.target.checked)}
                    className={['h-4 w-4 rounded', agreeInvalid ? 'border-rose-500 bg-rose-500/20' : 'border-white/20 bg-slate-900/70 text-cyan-500 focus:ring-cyan-500/40'].join(' ')}
                  />
                  Aceito os termos e política de privacidade.
                </label>
                {error && <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">{error}</div>}
              </div>

              {/* Submit / CTA */}
              <div>
                {isAgency ? (
                  <a
                    href="/contacto"
                    className="block w-full rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-4 py-3 text-center text-sm font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.25)] hover:opacity-95"
                  >
                    Contactar para orçamento
                  </a>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting || !contaOk || !agree}
                    className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.25)] hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? 'A redirecionar para pagamento…' : `Continuar para pagamento seguro`}
                  </button>
                )}
                <p className="pt-1 text-center text-[11px] text-slate-500">
                  {isAgency ? 'Plano Agências: será contactado pela equipa.' : 'Serás redirecionado para o Stripe para completar o pagamento.'}
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* MODAL */}
      {modal && (
        <Modal onClose={() => {
          if (modal.type === 'success') {
            if (redirectTimer.current) window.clearTimeout(redirectTimer.current)
            navigate(isAgency ? '/contacto' : '/')
          }
          setModal(null)
        }}>
          <div className="flex items-start gap-3">
            <div className={['mt-0.5 h-6 w-6 shrink-0 rounded-full', modal.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'].join(' ')} />
            <div>
              <div className="text-slate-100 font-semibold">
                {modal.type === 'success'
                  ? (isAgency ? 'Pedido enviado' : 'Conta criada com sucesso')
                  : 'Ocorreu um problema'}
              </div>
              <div className="mt-1 text-sm text-slate-300">{modal.message}</div>
              <div className="mt-4 flex gap-2">
                {modal.type === 'success' ? (
                  <a href={isAgency ? '/contacto' : '/'} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm text-white">
                    {isAgency ? 'Ir para Contacto' : 'Ir para a conta agora'}
                  </a>
                ) : (
                  <button onClick={()=>setModal(null)} className="rounded-lg border border-white/10 bg-slate-900/70 px-3 py-1.5 text-sm text-slate-200 hover:bg-white/5">
                    Tentar novamente
                  </button>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}

/* ---------- Subcomponentes ---------- */

function Stepper({ current, steps }: { current: 1|2; steps: string[] }) {
  return (
    <div className="mx-auto mt-5 flex max-w-2xl items-center justify-center gap-3">
      {steps.map((s, i) => {
        const idx = (i + 1) as 1|2
        const active = idx === current
        const done = idx < current
        return (
          <div key={s} className="flex items-center gap-2">
            <div className={['flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold',
              done ? 'bg-emerald-500 text-white' : active ? 'bg-gradient-to-r from-cyan-500 to-fuchsia-500 text-white' : 'bg-white/10 text-slate-300'
            ].join(' ')}>
              {idx}
            </div>
            <span className={['text-xs', active ? 'text-slate-200' : 'text-slate-400'].join(' ')}>{s}</span>
            {idx !== steps.length && <div className="mx-2 h-px w-8 bg-white/10" />}
          </div>
        )
      })}
    </div>
  )
}

function BillingToggle({ value, onChange }: { value: BillingCycle; onChange: (v: BillingCycle) => void }) {
  return (
    <div className="inline-flex rounded-xl border border-white/10 bg-slate-950/70 p-1">
      {(['monthly','annual'] as BillingCycle[]).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={[
            'px-3 py-1.5 text-sm rounded-lg transition',
            value === v ? 'bg-gradient-to-r from-cyan-500 to-fuchsia-500 text-white' : 'text-slate-300 hover:bg-white/5'
          ].join(' ')}
          aria-pressed={value === v}
        >
          {v === 'monthly' ? 'Mensal' : 'Anual (-17%)'}
        </button>
      ))}
    </div>
  )
}

function PlanCard({
  plan, selected, recommended, billing, onSelect
}: { plan: Plan; selected: boolean; recommended?: boolean; billing: BillingCycle; onSelect: () => void }) {
  const isAgency = plan.id === 'agencias'
  let priceBlock: React.ReactNode = null
  if (isAgency) {
    priceBlock = <div className="text-slate-400 text-sm font-semibold">Brevemente</div>
  } else if (plan.id === 'starter') {
    priceBlock = billing === 'monthly'
      ? (
        <div className="flex items-baseline gap-2">
          <span className="text-slate-400 line-through">{eur(PRICING.starter.monthly.original)}/mês</span>
          <span className="text-slate-100 font-semibold">{eur(PRICING.starter.monthly.current)}/mês</span>
          <span className="text-emerald-400 text-xs">(-{PRICING.starter.monthly.discountPct}%)</span>
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="flex items-baseline gap-2">
            <span className="text-slate-400 line-through">{eur(PRICING.starter.annual.original)}/ano</span>
            <span className="text-slate-100 font-semibold">{eur(PRICING.starter.annual.current)}/ano</span>
            <span className="text-emerald-400 text-xs">(-{PRICING.starter.annual.discountPct}%/ano)</span>
          </div>
          <div className="text-slate-400 text-xs">equiv. {eur(PRICING.starter.annual.equivMonthly)}/mês</div>
        </div>
      )
  } else if (plan.id === 'pro') {
    priceBlock = billing === 'monthly'
      ? (
        <div className="flex items-baseline gap-2">
          <span className="text-slate-400 line-through">{eur(PRICING.pro.monthly.original)}/mês</span>
          <span className="text-slate-100 font-semibold">{eur(PRICING.pro.monthly.current)}/mês</span>
          <span className="text-emerald-400 text-xs">(-{PRICING.pro.monthly.discountPct}%)</span>
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="flex items-baseline gap-2">
            <span className="text-slate-400 line-through">{eur(PRICING.pro.annual.original)}/ano</span>
            <span className="text-slate-100 font-semibold">{eur(PRICING.pro.annual.current)}/ano</span>
            <span className="text-emerald-400 text-xs">(-{PRICING.pro.annual.discountPct}%/ano)</span>
          </div>
          <div className="text-slate-400 text-xs">equiv. {eur(PRICING.pro.annual.equivMonthly)}/mês</div>
        </div>
      )
  }

  return (
    <button
      type="button"
      onClick={isAgency ? undefined : onSelect}
      disabled={isAgency}
      aria-pressed={selected && !isAgency}
      aria-disabled={isAgency}
      className={[
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border p-6 pt-12 text-left transition',
        'backdrop-blur will-change-transform',
        isAgency
          ? 'border-white/10 bg-slate-950/60 cursor-not-allowed opacity-70'
          : selected
            ? 'scale-[1.03] border-cyan-400/40 bg-gradient-to-br from-cyan-500/10 to-fuchsia-500/10 shadow-[0_14px_50px_rgba(0,0,0,0.35)] ring-1 ring-cyan-400/30'
            : 'border-white/10 bg-slate-950/70 hover:border-white/20 hover:bg-white/5',
      ].join(' ')}
    >
      {recommended && !isAgency && <Ribbon text="Recomendado" />}
      {isAgency && <Ribbon text="Brevemente" tone="slate" />}
      <div className="relative z-10">
        <div className="flex items-baseline justify-between">
          <h3 className="text-xl font-bold text-slate-100">{plan.name}</h3>
          {priceBlock}
        </div>
        <ul className="mt-4 space-y-2 text-sm text-slate-300">
          {plan.features.map((f) => (
            <li key={f} className="flex items-start gap-2">
              <CheckIcon /><span>{f}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6">
          <span className={[
            'inline-flex items-center rounded-xl px-4 py-2 text-sm font-semibold transition',
            isAgency
              ? 'border border-white/10 bg-slate-900/60 text-slate-400'
              : selected
                ? 'bg-gradient-to-r from-cyan-500 to-fuchsia-500 text-white'
                : 'border border-white/10 bg-slate-900/60 text-slate-200 group-hover:bg-white/5',
          ].join(' ')}>
            {isAgency ? 'Disponível em breve' : selected ? 'Selecionado' : `Escolher ${plan.name}`}
          </span>
        </div>
      </div>
    </button>
  )
}

function Ribbon({ text, tone = 'fuchsia' }: { text: string; tone?: 'fuchsia' | 'slate' }) {
  const toneCls = tone === 'fuchsia'
    ? 'border-fuchsia-500/30 bg-fuchsia-500/18 text-fuchsia-100 shadow-[0_8px_24px_rgba(217,70,239,0.25)]'
    : 'border-white/20 bg-white/80 text-slate-900 shadow-[0_8px_24px_rgba(148,163,184,0.25)]'
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-0">
      <div className={['ml-auto w-max translate-y-[-1px] rounded-b-md border border-t-0 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider', toneCls].join(' ')}>
        {text}
      </div>
    </div>
  )
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" className="mt-[2px] opacity-80" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  )
}

function Accordion({ title, defaultOpen = false, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/50">
      <button type="button" onClick={() => setOpen(v => !v)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left" aria-expanded={open}>
        <span className="text-sm font-semibold text-slate-200">{title}</span>
        <span className="text-slate-400">{open ? '–' : '+'}</span>
      </button>
      <div className={`px-4 pb-4 ${open ? 'block' : 'hidden'}`}>{children}</div>
    </div>
  )
}

/* Inputs reutilizáveis */
function InputText({
  label, placeholder, value, onChange, invalid, error, type = 'text', inputMode, maxLength, autoComplete
}: {
  label: string; placeholder?: string; value: string; onChange: (v: string) => void;
  invalid?: boolean; error?: string; type?: string; inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  maxLength?: number; autoComplete?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs text-slate-400">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e)=>onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        maxLength={maxLength}
        autoComplete={autoComplete}
        aria-invalid={invalid}
        className={[
          'w-full rounded-xl border px-3 py-2.5 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2',
          invalid ? 'border-rose-500/50 bg-rose-500/10 focus:ring-rose-500/40' : 'border-white/10 bg-slate-900/70 focus:ring-cyan-500/40'
        ].join(' ')}
      />
      {invalid && error && <p className="mt-1 text-xs text-rose-300">{error}</p>}
    </div>
  )
}

/* Modal genérico */
function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-slate-950/80 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
        {children}
        <button onClick={onClose} className="absolute right-3 top-3 rounded-md px-2 py-1 text-sm text-slate-300 hover:bg-white/5">Fechar</button>
      </div>
    </div>
  )
}
