import React from 'react'
import { useNavigate } from 'react-router-dom'

export default function CheckoutCancel() {
  const navigate = useNavigate()

  return (
    <section className="relative min-h-[70vh] py-16">
      <div className="container-xl">
        <div className="mx-auto max-w-2xl space-y-6 rounded-3xl border border-white/10 bg-slate-950/70 p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/20">
            <svg className="h-8 w-8 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>

          <h1 className="text-2xl font-bold text-slate-100">Pagamento cancelado</h1>

          <p className="text-sm text-slate-400">
            Cancelaste o processo de pagamento. Não foi efectuada qualquer cobrança.
          </p>

          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              Se encontraste algum problema ou tens dúvidas, contacta-nos.
            </p>
          </div>

          <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:justify-center">
            <button
              onClick={() => navigate('/checkout')}
              className="rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-6 py-2.5 text-sm font-semibold text-white"
            >
              Tentar novamente
            </button>
            <button
              onClick={() => navigate('/plans')}
              className="rounded-xl border border-white/10 bg-slate-900/50 px-6 py-2.5 text-sm font-semibold text-slate-200"
            >
              Ver planos
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
