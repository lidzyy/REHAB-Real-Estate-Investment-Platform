import React, { useMemo, useState } from 'react'
import { requestPasswordReset, resetPassword } from '@/lib/auth'
import { useSearchParams } from 'react-router-dom'

function isEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.toLowerCase())
}

function isStrongPassword(v: string) {
  return v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v)
}

export default function Recover() {
  const [params] = useSearchParams()
  const tokenParam = params.get('token') || ''
  const [email, setEmail] = useState('')
  const [requestStatus, setRequestStatus] = useState<string | null>(null)
  const [requestError, setRequestError] = useState<string | null>(null)
  const [devToken, setDevToken] = useState<string | null>(tokenParam ? tokenParam : null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [resetStatus, setResetStatus] = useState<string | null>(null)
  const [resetError, setResetError] = useState<string | null>(null)
  const [localToken, setLocalToken] = useState(tokenParam)

  const hasToken = useMemo(() => Boolean(localToken?.trim()), [localToken])

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault()
    setRequestError(null)
    setRequestStatus(null)
    setDevToken(null)
    if (!isEmail(email)) {
      setRequestError('Email inválido.')
      return
    }
    try {
      const res = await requestPasswordReset(email)
      setRequestStatus('Se existir conta, enviámos as instruções. Em desenvolvimento mostramos o token abaixo.')
      if (res.devToken) {
        setDevToken(res.devToken)
        setLocalToken(res.devToken)
      } else {
        setLocalToken('')
      }
    } catch (err: any) {
      setRequestError(err?.message || 'Não foi possível iniciar o reset.')
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    setResetError(null)
    setResetStatus(null)
    if (!hasToken) {
      setResetError('Falta o token de reset.')
      return
    }
    if (!isStrongPassword(password)) {
      setResetError('A nova password deve ter pelo menos 8 caracteres, incluindo letras e números.')
      return
    }
    if (password !== confirmPassword) {
      setResetError('As passwords não coincidem.')
      return
    }
    try {
      await resetPassword(localToken.trim(), password)
      setResetStatus('Password atualizada com sucesso! Já podes iniciar sessão.')
      setPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      setResetError(err?.message || 'Token inválido ou expirado.')
    }
  }

  return (
    <section className="relative min-h-[70vh] py-16">
      <div className="container-xl">
        <div className="mx-auto max-w-3xl space-y-10 rounded-3xl border border-white/10 bg-slate-950/70 p-8">
          <header className="space-y-2 text-center">
            <h1 className="text-3xl font-bold text-slate-100">Recuperar palavra-passe</h1>
            <p className="text-sm text-slate-400">
              Pede um link de recuperação ou define a nova password com o token recebido.
            </p>
          </header>

          <div className="grid gap-8 md:grid-cols-2">
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-100">Pedir link</h2>
                <p className="text-xs text-slate-400">Usa o email associado à tua conta.</p>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2.5 text-slate-200"
                  placeholder="nome@empresa.pt"
                  autoComplete="email"
                />
              </div>
              {requestError && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                  {requestError}
                </div>
              )}
              {requestStatus && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100">
                  {requestStatus}
                </div>
              )}
              {devToken && (
                <div className="space-y-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-100">
                  <div>Token (dev):</div>
                  <code className="block break-all text-[11px]">{devToken}</code>
                  <button
                    type="button"
                    className="rounded-md border border-cyan-500/40 px-2 py-1 text-[11px] text-cyan-100 hover:bg-cyan-500/20"
                    onClick={() => setLocalToken(devToken ?? '')}
                  >
                    Usar token
                  </button>
                </div>
              )}
              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-4 py-2.5 text-sm font-semibold text-white"
              >
                Enviar
              </button>
            </form>

            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-100">Definir nova password</h2>
                <p className="text-xs text-slate-400">Cola o token recebido por email.</p>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Token</label>
                <textarea
                  value={localToken}
                  onChange={(e) => setLocalToken(e.target.value)}
                  className="h-28 w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2.5 text-sm text-slate-200"
                  placeholder="cola aqui o token"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Nova password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2.5 text-slate-200"
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Confirmar password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2.5 text-slate-200"
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
              </div>
              {resetError && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                  {resetError}
                </div>
              )}
              {resetStatus && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100">
                  {resetStatus}
                </div>
              )}
              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white"
              >
                Guardar nova password
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-slate-500">
            Para testes locais mostramos o token diretamente aqui. Em produção será enviado por email.
          </p>
        </div>
      </div>
    </section>
  )
}
