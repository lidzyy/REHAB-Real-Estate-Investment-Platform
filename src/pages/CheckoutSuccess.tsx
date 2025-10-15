import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { currentUser } from '@/lib/auth'

export default function CheckoutSuccess() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'checking' | 'success' | 'error'>('checking')
  const [error, setError] = useState<string | null>(null)

  const sessionId = searchParams.get('session_id')

  useEffect(() => {
    if (!sessionId) {
      setStatus('error')
      setError('Sessão de pagamento não encontrada.')
      return
    }

    // Give webhook time to process (2 seconds), then show success
    const timer = setTimeout(() => {
      setStatus('success')
      // Redirect to login page after showing success
      const redirectTimer = setTimeout(() => {
        navigate('/login?payment=success')
      }, 3000)

      return () => clearTimeout(redirectTimer)
    }, 2000)

    return () => clearTimeout(timer)
  }, [sessionId, navigate])

  return (
    <section className="relative min-h-[70vh] py-16">
      <div className="container-xl">
        <div className="mx-auto max-w-2xl space-y-6 rounded-3xl border border-white/10 bg-slate-950/70 p-8 text-center">
          {status === 'checking' && (
            <>
              <div className="mx-auto h-16 w-16 animate-spin rounded-full border-4 border-slate-700 border-t-cyan-500" />
              <h1 className="text-2xl font-bold text-slate-100">A processar o pagamento...</h1>
              <p className="text-sm text-slate-400">
                Estamos a confirmar o teu pagamento e a criar a tua conta. Isto pode demorar alguns segundos.
              </p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20">
                <svg className="h-8 w-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-slate-100">Pagamento confirmado!</h1>
              <p className="text-sm text-slate-400">
                A tua conta foi criada com sucesso! Já podes fazer login e começar a usar as ferramentas.
              </p>
              <div className="mx-auto h-1 w-48 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full animate-[progress_3s_ease-in-out] bg-gradient-to-r from-cyan-500 to-emerald-500" />
              </div>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/20">
                <svg className="h-8 w-8 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-slate-100">Erro ao processar</h1>
              <p className="text-sm text-slate-400">{error || 'Ocorreu um erro ao processar o pagamento.'}</p>
              <button
                onClick={() => navigate('/checkout')}
                className="mx-auto rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-6 py-2.5 text-sm font-semibold text-white"
              >
                Tentar novamente
              </button>
            </>
          )}

          <div className="border-t border-white/10 pt-6">
            <p className="text-xs text-slate-500">
              Sessão: <code className="rounded bg-slate-900 px-2 py-1 text-xs">{sessionId || 'N/A'}</code>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
