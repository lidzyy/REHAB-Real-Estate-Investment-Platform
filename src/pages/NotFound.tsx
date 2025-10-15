import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="min-h-dvh grid place-items-center text-center p-6">
      <div>
        <h1 className="text-6xl font-bold">404</h1>
        <p className="mt-4 text-slate-300">Página não encontrada.</p>
        <Link to="/" className="inline-block mt-6 px-4 py-3 rounded-xl border border-white/15 hover:bg-slate-900">Voltar ao início</Link>
      </div>
    </div>
  )
}
