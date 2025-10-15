// src/pages/Account.tsx — versão estável com look & feel de landing + gestão de subscrição in-app
import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import RequireAuth from '@/components/RequireAuth'
import { useAuth } from '@/components/AuthProvider'
import ProfileMenu, { type ProfileMenuItem } from '@/components/ProfileMenu'
import SupportChat from '@/components/SupportChat'
import {
  deleteAccount as deleteAccountApi,
  updateSubscription as updateSubscriptionApi,
  updateProfile as updateProfileApi,
  type PackId,
  type User,
  type UpdateProfilePayload,
} from '@/lib/auth'

type PendingChange = {
  planId: PackId
  billing: 'monthly' | 'annual'
  chargeDateISO: string
  amount?: number
  status?: 'change' | 'cancel'
  fromPlanId?: PackId
  fromBilling?: 'monthly' | 'annual'
}
const PENDING_STORAGE_KEY = 'rehab:pendingPlanChange'

/**
 * Tools available per plan.
 */
export const TOOLSET: Record<
  PackId,
  { id: string; title: string; path: string; locked?: boolean; badge?: string; desc?: string }[]
> = {
  starter: [
    { id: 'imt', title: 'IMT — cálculo PT', path: '/ferramentas/imt', desc: 'Cálculo automático de IMT em Portugal.' },
    { id: 'ltv', title: 'Simulador LTV', path: '/ferramentas/ltv', desc: 'Rácio Loan-to-Value por cenário.' },
    { id: 'roi', title: 'Rentabilidade Bruta', path: '/ferramentas/roi', desc: 'Estimativa simples do retorno do investimento.' },
    { id: 'mercado', title: 'Mercado por Distrito (preview)', path: '/ferramentas/mercado', badge: 'Preview', desc: 'Amostra de dados reais (3 distritos).' },
  ],
  pro: [
    { id: 'imt', title: 'IMT — cálculo PT', path: '/ferramentas/imt', desc: 'Cálculo automático de IMT em Portugal.' },
    { id: 'ltv', title: 'Simulador LTV', path: '/ferramentas/ltv', desc: 'Rácio Loan-to-Value por cenário.' },
    { id: 'roi', title: 'Rentabilidade Bruta', path: '/ferramentas/roi', desc: 'Estimativa simples do retorno do investimento.' },
    { id: 'mercado', title: 'Mercado por Distrito (tempo real)', path: '/ferramentas/mercado', desc: 'Sinalização de tendências por zona.' },
    { id: 'custos', title: 'Custos de Escritura & IS', path: '/ferramentas/custos', desc: 'Escrituras, imposto de selo e mais.' },
    { id: 'cenarios', title: 'Cenários de Taxa (Euribor)', path: '/ferramentas/cenarios', desc: 'Stress test a prestações.' },
    { id: 'gestor-obras', title: 'Gestor de Obras e Fornecedores', path: '/ferramentas/gestor-obras', desc: 'Gestão completa de obras, orçamentos e pagamentos.' },
  ],
  agencias: [
    { id: 'imt', title: 'IMT — cálculo PT', path: '/ferramentas/imt', desc: 'Cálculo automático de IMT em Portugal.' },
    { id: 'ltv', title: 'Simulador LTV', path: '/ferramentas/ltv', desc: 'Rácio Loan-to-Value por cenário.' },
    { id: 'roi', title: 'Rentabilidade Bruta', path: '/ferramentas/roi', desc: 'Estimativa simples do retorno do investimento.' },
    { id: 'mercado', title: 'Mercado por Distrito (tempo real)', path: '/ferramentas/mercado', desc: 'Sinalização de tendências por zona.' },
    { id: 'custos', title: 'Custos de Escritura & IS', path: '/ferramentas/custos', desc: 'Escrituras, imposto de selo e mais.' },
    { id: 'cenarios', title: 'Cenários de Taxa (Euribor)', path: '/ferramentas/cenarios', desc: 'Stress test a prestações.' },
    { id: 'gestor-obras', title: 'Gestor de Obras e Fornecedores', path: '/ferramentas/gestor-obras', desc: 'Gestão completa de obras, orçamentos e pagamentos.' },
    { id: 'equipa', title: 'Gestão de Equipa & Relatórios', path: '/ferramentas/equipa', desc: 'Permissões, produtividade e reporting.' },
    { id: 'api', title: 'Acesso API & Integrações', path: '/ferramentas/api', desc: 'Liga CRM/ERP à ReHab Lab.' },
  ],
}

export default function Account() {
  return (
    <RequireAuth>
      <AccountContent />
    </RequireAuth>
  )
}

export function AccountContent() {
  const { user, logout, refresh } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const name = user?.profile?.name?.trim() || user?.email?.split('@')[0] || 'Utilizador'
  const avatarUrl = user?.profile?.avatarUrl ?? null
  const subscriptionPlanId = (user?.subscription?.planId ?? 'starter') as PackId
  const subscriptionBilling = (user?.subscription?.billing ?? 'monthly') as 'monthly' | 'annual'
  const [openManage, setOpenManage] = useState(false)
  const [pending, setPending] = useState<PendingChange | null>(null)
  const [changeNotice, setChangeNotice] = useState<PendingChange | null>(null)
  const [openProfileModal, setOpenProfileModal] = useState(false)
  const [openSettingsModal, setOpenSettingsModal] = useState(false)
  const [manageIntentHandled, setManageIntentHandled] = useState(false)
  const scrollAnimationRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (scrollAnimationRef.current !== null) {
        window.cancelAnimationFrame(scrollAnimationRef.current)
      }
    }
  }, [])

  useEffect(() => {
    const shouldLock = openManage || openProfileModal || openSettingsModal || Boolean(changeNotice)
    if (shouldLock) {
      const previous = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = previous
      }
    }
    return () => {}
  }, [openManage, openProfileModal, openSettingsModal, changeNotice])

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const manageParam = params.get('manage')
    let shouldOpen = false

    if (!manageIntentHandled && (manageParam === '1' || manageParam?.toLowerCase() === 'true')) {
      shouldOpen = true
    }

    let storedFlag = false
    try {
      const stored = window.localStorage.getItem('rehab:openManage')
      if (stored === '1') {
        storedFlag = true
        if (!manageIntentHandled) {
          shouldOpen = true
        }
      }
      if (storedFlag) {
        window.localStorage.removeItem('rehab:openManage')
      }
    } catch {}

    if (manageParam) {
      params.delete('manage')
      navigate(
        {
          pathname: location.pathname,
          search: params.toString() ? `?${params.toString()}` : '',
        },
        { replace: true },
      )
    }

    if (shouldOpen && !manageIntentHandled) {
      setOpenManage(true)
      setManageIntentHandled(true)
    }
  }, [location.pathname, location.search, manageIntentHandled, navigate])

  const scrollToSection = useCallback((id: string) => {
    if (typeof window === 'undefined') return
    const target = window.document.getElementById(id)
    if (!target) return
    if (scrollAnimationRef.current !== null) {
      window.cancelAnimationFrame(scrollAnimationRef.current)
    }
    const headerOffset = 80
    const startY = window.scrollY
    const elementPosition = target.getBoundingClientRect().top + window.scrollY
    const endY = elementPosition - headerOffset
    const distance = endY - startY
    const duration = Math.min(1400, Math.max(600, Math.abs(distance) * 0.6))
    let startTime: number | null = null

    const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

    function step(timestamp: number) {
      if (startTime === null) startTime = timestamp
      const elapsed = timestamp - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = easeInOut(progress)
      window.scrollTo({ top: startY + distance * eased })
      if (progress < 1) {
        scrollAnimationRef.current = window.requestAnimationFrame(step)
      } else {
        scrollAnimationRef.current = null
      }
    }

    scrollAnimationRef.current = window.requestAnimationFrame(step)
  }, [])

  // Carrega/limpa aviso pendente do localStorage e sincroniza com cancelamentos registados no servidor
  useEffect(() => {
    let pendingFound = false
    try {
      const raw = localStorage.getItem(PENDING_STORAGE_KEY)
      if (raw) {
        const parsed: PendingChange = JSON.parse(raw)
        if (!parsed.status) parsed.status = 'change'
        if (parsed.status === 'change') {
          if (!parsed.fromPlanId) parsed.fromPlanId = subscriptionPlanId
          if (!parsed.fromBilling) parsed.fromBilling = subscriptionBilling
        } else {
          if (!parsed.fromPlanId) parsed.fromPlanId = subscriptionPlanId
          if (!parsed.fromBilling) parsed.fromBilling = subscriptionBilling
        }
        const now = Date.now()
        const chargeTs = new Date(parsed.chargeDateISO).getTime()
        if (Number.isFinite(chargeTs)) {
          if (now > chargeTs + 36 * 60 * 60 * 1000) {
            localStorage.removeItem(PENDING_STORAGE_KEY)
            setPending(null)
          } else {
            localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(parsed))
            setPending(parsed)
            pendingFound = true
          }
        }
      }
    } catch {}

    if (!pendingFound && typeof user?.subscription?.cancelAt === 'number') {
      const cancelAt = user.subscription.cancelAt
      if (cancelAt > Date.now()) {
        const billingCycle = (user.subscription.billing ?? 'monthly') as 'monthly' | 'annual'
        const derived: PendingChange = {
          planId: subscriptionPlanId,
          billing: billingCycle,
          chargeDateISO: new Date(cancelAt).toISOString(),
          status: 'cancel',
          fromPlanId: subscriptionPlanId,
          fromBilling: billingCycle,
        }
        setPending(derived)
        localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(derived))
      }
    }
  }, [subscriptionPlanId, subscriptionBilling, user?.subscription?.cancelAt, user?.subscription?.billing])

  const pendingChargeTs = pending ? new Date(pending.chargeDateISO).getTime() : NaN
  const hasFuturePlanChange =
    pending?.status === 'change' && Number.isFinite(pendingChargeTs) && pendingChargeTs > Date.now()
  const effectivePlanId: PackId = hasFuturePlanChange ? pending.fromPlanId ?? subscriptionPlanId : subscriptionPlanId
  const effectiveBilling: 'monthly' | 'annual' =
    hasFuturePlanChange ? pending.fromBilling ?? subscriptionBilling : subscriptionBilling

  const billingLabel = effectiveBilling === 'annual' ? 'Anual' : 'Mensal'
  const tools = useMemo(() => TOOLSET[effectivePlanId], [effectivePlanId])

  const profileMenuItems = useMemo<ProfileMenuItem[]>(
    () => [
      { label: 'Editar perfil', onClick: () => setOpenProfileModal(true) },
      { label: 'Definições', onClick: () => setOpenSettingsModal(true) },
      { label: 'Terminar sessão', onClick: logout },
    ],
    [logout]
  )

  return (
    <>
      <AccountNavbar
        displayName={name}
        avatarUrl={avatarUrl}
        onOpenManage={() => setOpenManage(true)}
        profileItems={profileMenuItems}
        onNavigate={scrollToSection}
      />
      <section className="relative overflow-hidden">
      {/* BACKGROUND — vibe da landing */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 left-1/2 h-[42rem] w-[42rem] -translate-x-1/2 rounded-full bg-gradient-to-br from-cyan-500/15 via-fuchsia-500/10 to-indigo-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -right-32 h-[28rem] w-[28rem] rounded-full bg-fuchsia-500/15 blur-3xl" />
      </div>

      <div className="container-xl py-10 md:py-16">
        {/* HERO */}
        <header id="resumo" className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-10">
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={`Avatar de ${name}`}
                  className="h-14 w-14 rounded-full border border-white/20 object-cover shadow-lg shadow-slate-900/40"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-white/10 text-lg font-bold text-white shadow-lg shadow-slate-900/40">
                  {initialsFrom(name)}
                </div>
              )}
              <div>
                <p className="text-xs uppercase tracking-wider text-white/70">A tua conta</p>
                <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white md:text-4xl">
                  Bem-vindo de volta, {name}
                </h1>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <PlanBadge planId={effectivePlanId} />
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">
                    Ciclo: <strong className="ml-1">{billingLabel}</strong>
                  </span>
                </div>
                {pending && (
                  <div className="mt-3 max-w-2xl rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-50">
                    <PendingText pending={pending} />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* KPI STRIP */}
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <StatTile label="Ferramentas ativas" value={tools.length} hint="no teu plano" />
            <StatTile label="Plano" value={labelPlan(effectivePlanId)} hint={billingLabel} />
            <StatTile label="Último acesso" value={new Date().toLocaleDateString()} hint="local" />
          </div>

          {/* CTA STRIP */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <CTA href="#ferramentas" title="Abrir ferramentas" desc="Começa já a trabalhar" onAnchorNavigate={scrollToSection} />
            <CTA asButton onClick={() => setOpenManage(true)} title="Gerir subscrição" desc="Mudar plano ou faturação" />
          </div>
        </header>

        {/* TRUST BAR (placeholders) */}
        <div className="mx-auto mt-10 flex max-w-5xl flex-wrap items-center justify-center gap-x-8 gap-y-4 opacity-70">
          {['idealista', 'remax', 'era', 'kw', 'imo', 'casa.pt'].map((k) => (
            <div key={k} className="text-xs uppercase tracking-wide text-white/60">
              {k}
            </div>
          ))}
        </div>

        {/* FEATURES PREVIEW */}
        <section className="mt-12 grid gap-5 lg:grid-cols-3">
          <FeatureCard title="Velocidade" desc="Fluxo de trabalho desenhado para decisões em minutos, não horas." />
          <FeatureCard title="Transparência" desc="Cálculos legíveis, sem caixas negras. Tudo auditável." />
          <FeatureCard title="Escala" desc="Do investidor a solo à equipa: cresce sem atrito." />
        </section>

        {/* TOOLS GRID */}
        <h2 id="ferramentas" className="mt-14 text-xl font-semibold text-slate-100">
          As tuas ferramentas
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((t) => (
            <InternalToolCard key={t.id} {...t} planId={effectivePlanId} />
          ))}
        </div>

        {/* UPGRADE BANNER */}
        {effectivePlanId === 'starter' && (
          <div className="mt-10 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-fuchsia-500/15 to-cyan-500/10 p-6 md:p-8">
            <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">Desbloqueia dados em tempo real, cenários de taxa e relatórios.</h3>
                <p className="mt-1 text-sm text-white/80">
                  Faz upgrade para <strong>Pro</strong>. O novo valor só será cobrado no próximo ciclo.
                </p>
              </div>
              <button
                onClick={() => setOpenManage(true)}
                className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/20"
              >
                Gerir subscrição →
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Modal de gestão de subscrição */}
      {user && (
        <EditProfileModal
          open={openProfileModal}
          onClose={() => setOpenProfileModal(false)}
          user={user}
          onUpdated={refresh}
        />
      )}
      <SettingsModal
        open={openSettingsModal}
        onClose={() => setOpenSettingsModal(false)}
        user={user}
      />
      <ManageSubscriptionModal
        open={openManage}
        onClose={() => setOpenManage(false)}
        currentPlan={effectivePlanId}
        currentBilling={effectiveBilling}
        onPendingChange={setPending}
        onChangeScheduled={(pendingChange) => setChangeNotice(pendingChange)}
      />
      {changeNotice && <ChangeScheduledModal pending={changeNotice} onClose={() => setChangeNotice(null)} />}
      <SupportChat />
    </section>
    </>
  )
}

/* ——— COMPONENTES AUX ——— */
function AccountNavbar({
  displayName,
  avatarUrl,
  onOpenManage,
  profileItems,
  onNavigate,
}: {
  displayName: string
  avatarUrl: string | null
  onOpenManage: () => void
  profileItems: ProfileMenuItem[]
  onNavigate: (id: string) => void
}) {
  const links = [
    { id: 'resumo', label: 'Resumo' },
    { id: 'ferramentas', label: 'Ferramentas' },
  ]

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/80 backdrop-blur">
      <div className="container-xl flex h-16 items-center justify-between px-5">
        <a
          href="/"
          className="flex items-center gap-2 text-sm font-semibold tracking-tight text-white/80 transition hover:text-white"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-fuchsia-500 text-[11px] font-bold text-white">
            RH
          </span>
          <span>Área do cliente</span>
        </a>
        <nav className="hidden md:flex items-center gap-6 text-sm text-white/70">
          {links.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              className="transition hover:text-white"
              onClick={(event) => {
                event.preventDefault()
                onNavigate(id)
              }}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenManage}
            className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.07] px-4 py-2 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/15"
          >
            Gerir subscrição
          </button>
          <ProfileMenu displayName={displayName} items={profileItems} avatarUrl={avatarUrl ?? undefined} />
        </div>
      </div>
      <nav className="md:hidden border-t border-white/5 bg-slate-950/80">
        <div className="container-xl flex items-center gap-3 overflow-x-auto px-5 py-3 text-sm text-white/70">
          {links.map(({ id, label }) => (
            <a
              key={`mobile-${id}`}
              href={`#${id}`}
              className="whitespace-nowrap rounded-full border border-white/10 px-3 py-1 transition hover:border-white/30 hover:text-white"
              onClick={(event) => {
                event.preventDefault()
                onNavigate(id)
              }}
            >
              {label}
            </a>
          ))}
          <button
            type="button"
            onClick={onOpenManage}
            className="whitespace-nowrap rounded-full border border-white/10 px-3 py-1 text-white transition hover:border-white/30"
          >
            Gerir plano
          </button>
        </div>
      </nav>
    </header>
  )
}

function EditProfileModal({
  open,
  onClose,
  user,
  onUpdated,
}: {
  open: boolean
  onClose: () => void
  user: NonNullable<User>
  onUpdated: () => Promise<void> | void
}) {
  const initialName = user.profile?.name ?? ''
  const initialBio = user.profile?.bio ?? ''
  const initialBirthDate = user.profile?.birthDate ? user.profile.birthDate.slice(0, 10) : ''
  const avatarFromProfile = user.profile?.avatarUrl ?? null

  const [name, setName] = useState(initialName)
  const [bio, setBio] = useState(initialBio)
  const [birthDate, setBirthDate] = useState(initialBirthDate)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setName(initialName)
      setBio(initialBio)
      setBirthDate(initialBirthDate)
      setAvatarFile(null)
      setAvatarPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return null
      })
      setRemoveAvatar(false)
      setMessage(null)
      setError(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialName, initialBio, initialBirthDate])

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    }
  }, [avatarPreview])

  function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > 4 * 1024 * 1024) {
      setError('Imagem acima de 4MB.')
      event.target.value = ''
      return
    }
    setAvatarFile(file)
    setRemoveAvatar(false)
    setAvatarPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return URL.createObjectURL(file)
    })
  }

  function resetAvatarSelection() {
    setAvatarFile(null)
    setRemoveAvatar(false)
    setAvatarPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
  }

  function handleRemoveCurrentAvatar() {
    setAvatarFile(null)
    setAvatarPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    setRemoveAvatar(true)
  }

  async function fileToDataURL(file: File) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error || new Error('Falha ao ler ficheiro'))
      reader.readAsDataURL(file)
    })
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setMessage(null)

    try {
      setLoading(true)
      const payload: UpdateProfilePayload = {
        name: name.trim(),
      }

      payload.bio = bio.trim()
      payload.birthDate = birthDate

      if (avatarFile) {
        const dataUrl = await fileToDataURL(avatarFile)
        payload.avatarData = dataUrl
      } else if (removeAvatar) {
        payload.avatarData = null
      }

      const result = await updateProfileApi(payload)
      setMessage('Perfil atualizado com sucesso.')
      setAvatarFile(null)
      setAvatarPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return null
      })
      setRemoveAvatar(false)
      await onUpdated()
      if (result?.user?.profile?.name) {
        setName(result.user.profile.name)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : null
      setError(msg || 'Não foi possível salvar as alterações. Tenta novamente.')
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null
  const avatarToShow = removeAvatar ? null : avatarPreview || avatarFromProfile || null
  const initials = (user.profile?.name || user.email)
    .trim()
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
        className="relative z-10 w-full max-w-2xl rounded-3xl border border-white/10 bg-slate-950/95 p-6 text-sm text-white shadow-[0_30px_90px_rgba(8,47,73,0.65)]"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/70 transition hover:border-white/30 hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          aria-label="Fechar edição de perfil"
        >
          <svg aria-hidden="true" className="h-3.5 w-3.5" viewBox="0 0 14 14" fill="none">
            <path d="M3.1 3.1l7.8 7.8M10.9 3.1l-7.8 7.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>

        <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-cyan-100">
          Ajustar perfil
        </span>
        <h2 id="edit-profile-title" className="mt-3 text-2xl font-semibold text-white">
          Personaliza a tua conta
        </h2>
        <p className="mt-2 text-sm text-white/70">
          Atualiza nome, foto e detalhes. O email permanece como identificador principal.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-6 md:grid-cols-[220px,1fr]">
          <div>
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="relative h-32 w-32 overflow-hidden rounded-full border border-white/20 bg-white/10 shadow-lg shadow-slate-900/40">
                {avatarToShow ? (
                  <img src={avatarToShow} alt="Pré-visualização do avatar" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-white/80">
                    {initials || 'U'}
                  </div>
                )}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/80 transition hover:border-white/30 hover:bg-white/10 hover:text-white">
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                Mudar foto
              </label>
              {avatarFile && (
                <button
                  type="button"
                  onClick={resetAvatarSelection}
                  className="text-xs text-white/60 underline-offset-4 hover:text-white hover:underline"
                  disabled={loading}
                >
                  Remover seleção
                </button>
              )}
              {!avatarFile && avatarFromProfile && !removeAvatar && (
                <button
                  type="button"
                  onClick={handleRemoveCurrentAvatar}
                  className="text-xs text-white/60 underline-offset-4 hover:text-white hover:underline"
                  disabled={loading}
                >
                  Remover foto atual
                </button>
              )}
              {removeAvatar && avatarFromProfile && (
                <button
                  type="button"
                  onClick={() => setRemoveAvatar(false)}
                  className="text-xs text-white/60 underline-offset-4 hover:text-white hover:underline"
                  disabled={loading}
                >
                  Manter foto
                </button>
              )}
            </div>
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs text-white/60">
              Dica: usa uma foto quadrada (mín. 256x256). Aceitamos PNG, JPG ou WEBP até 4 MB.
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs uppercase tracking-wide text-white/60">Nome</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/30"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide text-white/60">Email</label>
              <input
                type="email"
                value={user.email}
                disabled
                className="mt-1 w-full cursor-not-allowed rounded-xl border border-white/10 bg-slate-900/40 px-3 py-2 text-sm text-white/70"
              />
              <p className="mt-1 text-xs text-white/50">O email é o identificador único da conta e não pode ser alterado.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/70">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white">Gestão da palavra-passe</h3>
                  <p className="mt-1 text-xs text-white/60">
                    Para reforçar a segurança usamos o fluxo dedicado de recuperação. Recebes um link seguro para definir a nova
                    palavra-passe.
                  </p>
                </div>
                <a
                  href="/recuperar"
                  className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/10"
                >
                  Mudar palavra-passe
                </a>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs uppercase tracking-wide text-white/60">Data de nascimento</label>
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/30"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs uppercase tracking-wide text-white/60">Pequena bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={4}
                  placeholder="Conta-nos o teu foco no mercado imobiliário."
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/30"
                />
              </div>
            </div>

            {message && (
              <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-100">
                {message}
              </div>
            )}
            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm text-rose-100">
                {error}
              </div>
            )}

            <div className="flex flex-col justify-end gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-4 py-2 text-sm font-medium text-white/80 transition hover:border-white/30 hover:bg-white/10 hover:text-white disabled:opacity-60"
              >
                Fechar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white shadow-[0_14px_35px_rgba(14,165,233,0.35)] transition hover:shadow-[0_18px_45px_rgba(14,165,233,0.45)] disabled:opacity-60"
              >
                {loading ? 'A guardar…' : 'Guardar alterações'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

function SettingsModal({ open, onClose, user }: { open: boolean; onClose: () => void; user: User }) {
  if (!open) return null

  const planId = (user?.subscription?.planId as PackId | undefined) ?? 'starter'
  const currentPlanLabel = labelPlan(planId)
  const billingLabel = user?.subscription?.billing === 'annual' ? 'Anual' : 'Mensal'
  const email = user?.email ?? '—'

  const ideaGroups: Array<{
    title: string
    badge: string
    description: string
    items: { label: string; note: string; status: 'Em breve' | 'Em estudo' | 'Planeado' }[]
  }> = [
    {
      title: 'Preferências de interface',
      badge: 'UX',
      description: 'Configurações para adaptar o produto ao teu fluxo diário.',
      items: [
        {
          label: 'Tema claro / escuro automático',
          note: 'Guardar a preferência por dispositivo e alinhar com o modo do sistema.',
          status: 'Em breve',
        },
        {
          label: 'Idioma da aplicação e relatórios',
          note: 'Alternar entre PT-PT e EN, ajustando também templates e formatos.',
          status: 'Em estudo',
        },
        {
          label: 'Formato monetário e separadores',
          note: 'Definir € / £ / $ e casas decimais para partilhas com clientes internacionais.',
          status: 'Planeado',
        },
      ],
    },
    {
      title: 'Segurança & acesso',
      badge: 'Segurança',
      description: 'Controla quem entra e que dados ficam disponíveis.',
      items: [
        {
          label: 'Autenticação de dois fatores (2FA)',
          note: 'Integração com app OTP ou SMS para reforçar o login.',
          status: 'Em breve',
        },
        {
          label: 'Sessões ativas e encerramento remoto',
          note: 'Ver dispositivos ligados e terminar acessos com um clique.',
          status: 'Em estudo',
        },
        {
          label: 'Exportação de registos de auditoria',
          note: 'Download em CSV com eventos-chave para compliance interno.',
          status: 'Planeado',
        },
      ],
    },
    {
      title: 'Notificações & relatórios',
      badge: 'Ops',
      description: 'Mantém a equipa alinhada com alertas e resumos à medida.',
      items: [
        {
          label: 'Resumo semanal por email',
          note: 'Highlights de mercado, captação e métricas principais numa digest única.',
          status: 'Em breve',
        },
        {
          label: 'Alertas em tempo real',
          note: 'Notificações push/email para vacância, yield alvo e crédito aprovado.',
          status: 'Em estudo',
        },
        {
          label: 'Automação Zapier / Webhooks',
          note: 'Disparar workflows sempre que partilhas um estudo ou fecham negócio.',
          status: 'Planeado',
        },
      ],
    },
    {
      title: 'Equipa & colaboração',
      badge: 'Equipa',
      description: 'Ferramentas para operar com vários consultores e parceiros.',
      items: [
        {
          label: 'Perfis e permissões por função',
          note: 'Controla quem pode editar dados sensíveis ou exportar relatórios.',
          status: 'Em breve',
        },
        {
          label: 'Espaços partilhados com clientes',
          note: 'Dashboards só de leitura com branding e métricas acordadas.',
          status: 'Em estudo',
        },
        {
          label: 'Biblioteca de templates e checklists',
          note: 'Armazena propostas, emails e scripts prontos a reutilizar.',
          status: 'Planeado',
        },
      ],
    },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8">
      <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm transition-opacity" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-settings-title"
        className="relative z-10 flex h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-950/95 text-sm text-white shadow-[0_30px_90px_rgba(8,47,73,0.65)] focus:outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/70 transition hover:border-white/30 hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          aria-label="Fechar definições"
        >
          <svg aria-hidden="true" className="h-3.5 w-3.5" viewBox="0 0 14 14" fill="none">
            <path d="M3.1 3.1l7.8 7.8M10.9 3.1l-7.8 7.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>

        <div className="overflow-y-auto px-6 py-6 md:px-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-cyan-100">
            Definições da conta
          </span>
          <h2 id="account-settings-title" className="mt-3 text-2xl font-semibold text-white">
            Personaliza a tua experiência
          </h2>
          <p className="mt-2 text-sm text-white/70">
            Estas são as áreas que estamos a preparar para te dar mais controlo sobre a conta. Partilha as tuas prioridades para
            subirmos cada item no roadmap.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <div className="text-xs uppercase tracking-wide text-white/60">Estado atual</div>
            <div className="mt-3 space-y-2 text-sm text-white/80">
              <div><span className="text-white/50">Email:</span> <span className="text-white font-medium">{email}</span></div>
              <div>
                <span className="text-white/50">Plano:</span>{' '}
                <span className="text-white font-medium">{currentPlanLabel}</span>{' '}
                <span className="text-white/50">•</span>{' '}
                <span className="text-white/80">{billingLabel}</span>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <div className="text-xs uppercase tracking-wide text-white/60">Ações imediatas</div>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
              <li className="flex items-start gap-2">
                <span className="mt-1 inline-flex h-1.5 w-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-400" />
                <span>Atualiza o avatar e bio no menu “Editar perfil” para personalizar relatórios enviados.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 inline-flex h-1.5 w-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-400" />
                <span>Define preferências de partilha: emails automáticos e exportações ficam registados na área de auditoria.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 inline-flex h-1.5 w-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-400" />
                <span>Explora integrações via API para automatizar onboarding de leads e sincronizar dados financeiros.</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-6 grid gap-5">
          {ideaGroups.map((group) => (
            <div key={group.title} className="rounded-3xl border border-white/10 bg-white/[0.02] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-white">{group.title}</h3>
                <span className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/70">
                  {group.badge}
                </span>
              </div>
              <p className="mt-2 text-sm text-white/70">{group.description}</p>
              <ul className="mt-4 space-y-3">
                {group.items.map((item) => (
                  <li
                    key={item.label}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <span className="text-sm font-medium text-white">{item.label}</span>
                      <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/70">
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-white/70">{item.note}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-white/10 pt-4 text-sm text-white/70 sm:flex-row sm:items-center sm:justify-between">
          <p>Falta alguma opção? Diz-nos o que faz mais falta à tua operação.</p>
          <a
            href="/suporte"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-sm font-medium text-white transition hover:border-white/30 hover:bg-white/12 sm:w-auto"
          >
            Sugerir prioridade →
          </a>
        </div>
        </div>
      </div>
    </div>
  )
}

function PendingText({ pending }: { pending: PendingChange }) {
  const date = new Date(pending.chargeDateISO)
  const status = pending.status ?? 'change'
  const currentPlanText = labelPlan(pending.fromPlanId ?? pending.planId)
  const planText = labelPlan(pending.planId)
  if (status === 'cancel') {
    return (
      <span>
        A subscrição será <strong>cancelada</strong> em <strong>{formatDatePT(date)}</strong> e a tua conta será removida. Manténs
        o acesso atual até lá; se mudares de ideias mais tarde, inicia uma nova subscrição.
      </span>
    )
  }

  if (pending.planId === 'agencias' || typeof pending.amount !== 'number') {
    return (
      <span>
        Manténs o plano <strong>{currentPlanText}</strong> até <strong>{formatDatePT(date)}</strong>. A partir desse dia passas
        para <strong>{planText}</strong>; a equipa vai confirmar o valor antes da mudança. As ferramentas do novo plano ficam
        disponíveis apenas a partir dessa data.
      </span>
    )
  }

  const amountText = formatMoneyEUR(pending.amount, pending.billing)
  return (
    <span>
      Manténs o plano <strong>{currentPlanText}</strong> até <strong>{formatDatePT(date)}</strong>. Depois disso será cobrado{' '}
      <strong>{amountText}</strong> referente ao plano <strong>{planText}</strong>. As ferramentas do novo plano ficam
      disponíveis a partir dessa data.
    </span>
  )
}

function StatTile({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <div className="text-xs uppercase tracking-wide text-white/60">{label}</div>
      <div className="mt-1 text-2xl font-bold text-white">{value}</div>
      {hint && <div className="mt-1 text-xs text-white/60">{hint}</div>}
    </div>
  )
}

function CTA({
  href,
  title,
  desc,
  asButton,
  onClick,
  onAnchorNavigate,
}: {
  href?: string
  title: string
  desc: string
  asButton?: boolean
  onClick?: () => void
  onAnchorNavigate?: (id: string) => void
}) {
  const common =
    'group flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/10'
  if (asButton) {
    return (
      <button onClick={onClick} className={common}>
        <div>
          <div className="text-sm font-semibold text-white">{title}</div>
          <div className="text-xs text-white/70">{desc}</div>
        </div>
        <span className="translate-x-0 transition group-hover:translate-x-1">→</span>
      </button>
    )
  }
  return (
    <a
      href={href!}
      className={common}
      onClick={(event) => {
        if (href && href.startsWith('#') && onAnchorNavigate) {
          event.preventDefault()
          onAnchorNavigate(href.slice(1))
        }
      }}
    >
      <div>
        <div className="text-sm font-semibold text-white">{title}</div>
        <div className="text-xs text-white/70">{desc}</div>
      </div>
      <span className="translate-x-0 transition group-hover:translate-x-1">→</span>
    </a>
  )
}

function FeatureCard({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="text-sm font-semibold text-white">{title}</div>
      <div className="mt-1 text-sm text-white/75">{desc}</div>
    </div>
  )
}

export function InternalToolCard({
  id,
  title,
  path,
  locked,
  badge,
  desc,
  planId,
}: {
  id: string
  title: string
  path: string
  locked?: boolean
  badge?: string
  desc?: string
  planId: PackId
}) {
  const isLocked = locked && planId === 'starter'
  const Tag: any = isLocked ? 'div' : 'a'
  return (
    <Tag
      href={isLocked ? undefined : path}
      className="block rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/10"
    >
      <div className="flex items-start justify-between">
        <h3 className="text-lg font-semibold text-slate-100">{title}</h3>
        {badge && (
          <span className="rounded-md bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-2 py-0.5 text-[10px] font-bold text-white">
            {badge}
          </span>
        )}
      </div>
      {desc && <p className="mt-1 text-sm text-white/70">{desc}</p>}
      {isLocked ? (
        <div className="mt-3 text-sm text-fuchsia-200/90">Disponível no plano <strong>Pro</strong>.</div>
      ) : (
        <div className="mt-3 text-sm text-slate-300">Aceder à ferramenta →</div>
      )}
    </Tag>
  )
}

export function labelPlan(id: PackId) {
  switch (id) {
    case 'pro':
      return 'Pro'
    case 'agencias':
      return 'Agências'
    default:
      return 'Starter'
  }
}

function PlanBadge({ planId }: { planId: PackId }) {
  const label = labelPlan(planId)
  return (
    <span className="inline-flex items-center rounded-full bg-gradient-to-r from-cyan-500/30 to-fuchsia-500/30 px-3 py-1 text-xs text-white ring-1 ring-inset ring-white/20">
      Plano: <strong className="ml-1">{label}</strong>
    </span>
  )
}

function initialsFrom(name: string) {
  const n = name.trim()
  const parts = n.split(' ')
  if (parts.length === 1) return parts[0][0].toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

// Export ToolCard alias para compatibilidade com Home.tsx
export { InternalToolCard as ToolCard }

/* —— Modal de Gestão de Subscrição —— */
function Radio({
  name,
  value,
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  name: string
  value: string
  checked: boolean
  onChange: (v: string) => void
  label: string
  hint?: string
  disabled?: boolean
}) {
  return (
    <label className={['flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3', disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-white/20'].join(' ')}>
      <input
        type="radio"
        className="mt-1"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
      <div>
        <div className="text-sm font-medium text-white">
          {label}
          {disabled && checked && <span className="ml-2 text-[10px] uppercase tracking-wide text-white/50">(atual)</span>}
        </div>
        {hint && <div className="text-xs text-white/70">{hint}</div>}
      </div>
    </label>
  )
}

function ManageSubscriptionModal({
  open,
  onClose,
  currentPlan,
  currentBilling,
  onPendingChange,
  onChangeScheduled,
}: {
  open: boolean
  onClose: () => void
  currentPlan: PackId
  currentBilling: 'monthly' | 'annual'
  onPendingChange: (pending: PendingChange) => void
  onChangeScheduled?: (pending: PendingChange) => void
}) {
  const [plan, setPlan] = useState<PackId>(currentPlan)
  const [billing, setBilling] = useState<'monthly' | 'annual'>(currentBilling)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const agenciasRequiresContact = currentPlan !== 'agencias'

  useEffect(() => {
    if (open) {
      setPlan(currentPlan)
      setBilling(currentBilling)
      setMessage(null)
      setLoading(false)
      setConfirmDelete(false)
      setDeleteLoading(false)
      setDeleteError(null)
    } else {
      setConfirmDelete(false)
      setDeleteLoading(false)
      setDeleteError(null)
    }
  }, [open, currentPlan, currentBilling])

  const isSameSelection = plan === currentPlan && billing === currentBilling

  async function handleSave() {
    if (plan === 'agencias' && currentPlan !== 'agencias') {
      setMessage('Para aderir ao plano Agências, contacta a equipa Rehab para uma avaliação personalizada.')
      return
    }
    try {
      setLoading(true)
      setMessage(null)
      const result = await updateSubscriptionApi(plan, billing)
      const chargeDateISO = result.nextChargeISO
      const amount = typeof result.amount === 'number' ? result.amount : undefined
      const pendingObj: PendingChange = {
        planId: plan,
        billing,
        chargeDateISO,
        status: 'change',
        fromPlanId: currentPlan,
        fromBilling: currentBilling,
        ...(amount !== undefined ? { amount } : {}),
      }
      localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(pendingObj))
      onPendingChange(pendingObj)
      onChangeScheduled?.(pendingObj)
      onClose()
      try {
        window.dispatchEvent(new Event('rehab:pendingPlanChange'))
      } catch {}
    } catch (e) {
      const msg = e instanceof Error ? e.message : null
      setMessage(msg || 'Não foi possível atualizar agora. Tenta novamente dentro de momentos.')
    } finally {
      setLoading(false)
    }
  }

  const openDeleteConfirm = () => {
    setDeleteError(null)
    setConfirmDelete(true)
  }

  async function handleConfirmDelete() {
    try {
      setDeleteLoading(true)
      setDeleteError(null)
      try {
        localStorage.removeItem(PENDING_STORAGE_KEY)
      } catch {}
      const result = await deleteAccountApi()
      const cancelDate = new Date(result.cancelAtISO)
      const pendingObj: PendingChange = {
        planId: currentPlan,
        billing: currentBilling,
        chargeDateISO: result.cancelAtISO,
        status: 'cancel',
        fromPlanId: currentPlan,
        fromBilling: currentBilling,
      }
      localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(pendingObj))
      onPendingChange(pendingObj)
      onChangeScheduled?.(pendingObj)
      setMessage(
        `Cancelamento agendado. A tua conta será removida em ${formatDatePT(cancelDate)}. Até lá podes continuar a usar a plataforma.`
      )
      setConfirmDelete(false)
      setDeleteLoading(false)
      setPlan(currentPlan)
      setBilling(currentBilling)
      try {
        window.dispatchEvent(new Event('rehab:pendingPlanChange'))
      } catch {}
    } catch (e) {
      const msg = e instanceof Error ? e.message : null
      setDeleteError(msg || 'Não foi possível cancelar agora. Tenta novamente dentro de momentos.')
      setDeleteLoading(false)
    }
  }

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-subscription-title"
        className="relative z-10 w-full max-w-xl rounded-3xl border border-white/10 bg-slate-950/95 p-6 text-sm text-white shadow-[0_30px_90px_rgba(8,47,73,0.65)] focus:outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/70 transition hover:border-white/30 hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          aria-label="Fechar gestão de subscrição"
        >
          <svg aria-hidden="true" className="h-3.5 w-3.5" viewBox="0 0 14 14" fill="none">
            <path d="M3.1 3.1l7.8 7.8M10.9 3.1l-7.8 7.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
        <div className={confirmDelete ? 'pointer-events-none blur-[1px]' : ''} aria-hidden={confirmDelete}>

        <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-cyan-100">
          Gestão de plano
        </span>
        <h2 id="manage-subscription-title" className="mt-3 text-2xl font-semibold text-white">
          Ajusta o teu plano ou ciclo de faturação
        </h2>
        <p className="mt-2 text-sm text-white/70">
          Escolhe a combinação que preferes. <strong>O novo valor só é cobrado no próximo ciclo.</strong>
        </p>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-xs uppercase tracking-wide text-white/60">Plano</div>
            <div className="mt-3 grid gap-2">
              <Radio
                name="plan"
                value="starter"
                checked={plan === 'starter'}
                onChange={(v) => setPlan(v as PackId)}
                label="Starter"
                hint="Ferramentas base"
                disabled={currentPlan === 'starter'}
              />
              <Radio
                name="plan"
                value="pro"
                checked={plan === 'pro'}
                onChange={(v) => setPlan(v as PackId)}
                label="Pro"
                hint="Dados em tempo real & cenários"
                disabled={currentPlan === 'pro'}
              />
              <Radio
                name="plan"
                value="agencias"
                checked={plan === 'agencias'}
                onChange={(v) => setPlan(v as PackId)}
                label="Agências"
                hint={
                  agenciasRequiresContact
                    ? 'Contacta a equipa Rehab para uma avaliação antes de aderir.'
                    : 'Equipa, relatórios e integrações'
                }
                disabled={agenciasRequiresContact}
              />
            </div>
            {agenciasRequiresContact && (
              <div className="mt-3 rounded-xl border border-dashed border-cyan-400/40 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-100">
                Fala connosco via <a href="/suporte" className="font-semibold underline hover:text-cyan-50">suporte</a> para avaliar se o plano Agências faz sentido para a tua operação.
              </div>
            )}
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-xs uppercase tracking-wide text-white/60">Faturação</div>
            <div className="mt-3 grid gap-2">
              <Radio
                name="billing"
                value="monthly"
                checked={billing === 'monthly'}
                onChange={(v) => setBilling(v as 'monthly' | 'annual')}
                label="Mensal"
                hint="Cobrança mês a mês"
              />
              <Radio
                name="billing"
                value="annual"
                checked={billing === 'annual'}
                onChange={(v) => setBilling(v as 'monthly' | 'annual')}
                label="Anual"
                hint="Poupa face ao mensal"
              />
            </div>
          </div>
        </div>

        {message && (
          <div className="mt-5 rounded-2xl border border-white/15 bg-white/[0.05] px-4 py-3 text-sm text-white/90">
            {message}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            onClick={openDeleteConfirm}
            disabled={loading || deleteLoading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-100 transition hover:bg-rose-500/20 disabled:opacity-60 sm:w-auto"
          >
            {deleteLoading ? 'A processar…' : 'Cancelar subscrição'}
          </button>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              onClick={onClose}
              disabled={loading || deleteLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-4 py-2 text-sm font-medium text-white/80 transition hover:border-white/30 hover:bg-white/10 hover:text-white disabled:opacity-60 sm:w-auto"
            >
              Fechar
            </button>
            <button
              onClick={handleSave}
              disabled={loading || deleteLoading || isSameSelection}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white shadow-[0_14px_35px_rgba(14,165,233,0.35)] transition hover:shadow-[0_18px_45px_rgba(14,165,233,0.45)] disabled:opacity-60 sm:w-auto"
            >
              {loading ? 'A guardar…' : 'Guardar alterações'}
            </button>
          </div>
        </div>
        </div>
        {confirmDelete && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/85 px-4 py-6 backdrop-blur-sm">
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="confirm-delete-title"
              aria-describedby="confirm-delete-description"
              className="w-full max-w-sm rounded-2xl border border-white/10 bg-slate-950/95 p-5 text-left shadow-[0_24px_70px_rgba(8,47,73,0.6)]"
            >
              <h3 id="confirm-delete-title" className="text-lg font-semibold text-white">Cancelar subscrição e apagar conta?</h3>
              <p id="confirm-delete-description" className="mt-3 text-sm text-white/75">
                Pretendes terminar a subscrição no final do ciclo? A tua conta é removida nessa data; para voltar a usar o REHAB,
                inicia uma nova subscrição. Esta ação é irreversível.
              </p>
              {deleteError && (
                <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-100">
                  {deleteError}
                </div>
              )}
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={deleteLoading}
                  onClick={() => {
                    setConfirmDelete(false)
                    setDeleteError(null)
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-4 py-2 text-sm font-medium text-white/80 transition hover:border-white/30 hover:bg-white/10 hover:text-white disabled:opacity-60 sm:w-auto"
                >
                  Manter conta
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deleteLoading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/50 bg-rose-600/90 px-4 py-2 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(225,29,72,0.4)] transition hover:bg-rose-500 disabled:opacity-60 sm:w-auto"
                >
                  {deleteLoading ? 'A apagar…' : 'Apagar conta'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function ChangeScheduledModal({ pending, onClose }: { pending: PendingChange; onClose: () => void }) {
  const status = pending.status ?? 'change'
  const isCancel = status === 'cancel'
  const planLabel = labelPlan(pending.planId)
  const currentPlanLabel = labelPlan(pending.fromPlanId ?? pending.planId)
  const chargeDate = new Date(pending.chargeDateISO)
  const formattedDate = Number.isNaN(chargeDate.getTime()) ? null : formatDatePT(chargeDate)
  const dateLabel = formattedDate ?? 'ao final do ciclo em curso'
  const amountText = typeof pending.amount === 'number' ? formatMoneyEUR(pending.amount, pending.billing) : null
  const needsManualQuote = pending.planId === 'agencias' || !amountText

  const badgeClass = isCancel
    ? 'inline-flex items-center gap-2 rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-rose-100'
    : 'inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-100'
  const badgeLabel = isCancel ? 'Cancelamento agendado' : 'Alteração confirmada'
  const title = isCancel ? 'Cancelamento confirmado' : `Plano ${planLabel} agendado`

  const firstParagraph = isCancel ? (
    <>
      Continuas com o plano <strong>{currentPlanLabel}</strong> até <strong>{dateLabel}</strong>. Até lá manténs o acesso
      completo às ferramentas. Quando esse ciclo terminar, a conta será removida definitivamente.
    </>
  ) : needsManualQuote ? (
    <>
      Manténs o plano <strong>{currentPlanLabel}</strong> até <strong>{dateLabel}</strong>. Nessa data passas para{' '}
      <strong>{planLabel}</strong>; a equipa confirma os detalhes antes da mudança. As ferramentas do novo plano ficam
      disponíveis nessa data.
    </>
  ) : (
    <>
      Manténs o plano <strong>{currentPlanLabel}</strong> até <strong>{dateLabel}</strong>. Nesse dia será cobrado{' '}
      <strong>{amountText}</strong> referente ao plano <strong>{planLabel}</strong>. As ferramentas do novo plano ficam
      disponíveis a partir dessa data.
    </>
  )

  const secondParagraph = isCancel ? (
    <>Não serão feitas novas cobranças. Recebes um email de confirmação assim que o cancelamento ficar concluído.</>
  ) : (
    <>
      Se precisares de ajustar novamente, abre a área <strong>Gerir subscrição</strong> quando quiseres.
    </>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8">
      <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm transition-opacity" onClick={onClose} />
      <div
        role="status"
        aria-live="polite"
        className="relative z-10 w-full max-w-md rounded-3xl border border-white/10 bg-slate-950/95 p-6 text-sm text-white shadow-[0_30px_90px_rgba(8,47,73,0.65)] focus:outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/70 transition hover:border-white/30 hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          aria-label="Fechar aviso de alteração de plano"
        >
          <svg aria-hidden="true" className="h-3.5 w-3.5" viewBox="0 0 14 14" fill="none">
            <path d="M3.1 3.1l7.8 7.8M10.9 3.1l-7.8 7.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>

        <span className={badgeClass}>{badgeLabel}</span>
        <h2 className="mt-3 text-2xl font-semibold text-white">{title}</h2>
        <p className="mt-3 text-sm text-white/75">{firstParagraph}</p>
        <p className="mt-4 text-sm text-white/70">{secondParagraph}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white shadow-[0_14px_35px_rgba(14,165,233,0.35)] transition hover:shadow-[0_18px_45px_rgba(14,165,233,0.45)] sm:w-auto"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  )
}

function formatDatePT(d: Date) {
  return d.toLocaleDateString('pt-PT')
}

function formatMoneyEUR(v?: number, billing?: 'monthly' | 'annual') {
  if (typeof v !== 'number') return 'o valor do plano escolhido'
  const amount = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(v)
  return billing === 'annual' ? `${amount}/ano` : `${amount}/mês`
}
