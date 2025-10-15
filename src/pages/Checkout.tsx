import React, { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { checkoutComplete } from '@/lib/auth'

function useQuery() { return new URLSearchParams(useLocation().search) }
function isEmail(v: string) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.toLowerCase()) }

export default function Checkout() {
  const query = useQuery(); const navigate = useNavigate()
  const plan = (query.get('plan') || 'starter') as 'starter'|'pro'|'agencias'
  const planName = useMemo(() => ({starter:'Starter', pro:'Pro', agencias:'Agências'})[plan], [plan])
  const [email, setEmail] = useState(''); const [pwd, setPwd] = useState(''); const [pwd2, setPwd2] = useState('')
  const [agree, setAgree] = useState(true); const [err, setErr] = useState<string|null>(null); const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault(); setErr(null)
    if (!isEmail(email)) return setErr('Email inválido.')
    if (pwd.length < 6) return setErr('Password muito curta (mín. 6).')
    if (pwd !== pwd2) return setErr('Passwords não coincidem.')
    if (!agree) return setErr('Aceita os termos.')
    setLoading(true)
    try {
      await checkoutComplete(email, pwd, plan)
      navigate('/') // já vem autenticado via cookie
    } catch (e: any) {
      setErr(e?.message || 'Falha no checkout.')
    } finally { setLoading(false) }
  }

  return (
    <section className="relative py-16">
      <div className="container-xl">
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-8 backdrop-blur">
            <h1 className="text-3xl font-extrabold text-slate-100">Checkout — {planName}</h1>
            <p className="mt-2 text-slate-400">A tua conta será criada no final.</p>

            <form onSubmit={onSubmit} className="mt-6 space-y-5">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Email</label>
                <input
                  type="email" inputMode="email" autoComplete="email"
                  value={email} onChange={e=>setEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2.5 text-slate-200"
                  placeholder="nome@empresa.pt"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Password</label>
                  <input
                    type="password" value={pwd} onChange={e=>setPwd(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2.5 text-slate-200" placeholder="••••••••"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Confirmar</label>
                  <input
                    type="password" value={pwd2} onChange={e=>setPwd2(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2.5 text-slate-200" placeholder="••••••••"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input type="checkbox" checked={agree} onChange={e=>setAgree(e.target.checked)} className="h-4 w-4 rounded border-white/20 bg-slate-900/70 text-cyan-500" />
                Aceito os termos e política de privacidade.
              </label>

              {err && <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">{err}</div>}

              <button
                type="submit" disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {loading ? 'A processar…' : `Pagar e criar conta (${planName})`}
              </button>

              <p className="pt-2 text-center text-xs text-slate-500">Pagamento simulado para DEV.</p>
            </form>
          </div>

          {/* Resumo do pack */}
          <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-8 backdrop-blur">
            <h2 className="text-lg font-semibold text-slate-200">Resumo</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              {plan === 'starter' && (<>
                <li>• €/m² básicos</li><li>• Estimativas rápidas de IMT/IS</li>
              </>)}
              {plan === 'pro' && (<>
                <li>• IMT/IS oficial por escalões</li><li>• Export PDF/Excel</li><li>• Comparador crédito</li>
              </>)}
              {plan === 'agencias' && (<>
                <li>• Tudo do Pro</li><li>• Multiutilizador</li><li>• Marca branca</li>
              </>)}
            </ul>
            <a href="/planos" className="mt-6 inline-block text-sm text-cyan-300 hover:text-cyan-200">Mudar pack</a>
          </div>
        </div>
      </div>
    </section>
  )
}
