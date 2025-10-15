import { useEffect } from 'react'

export default function Navbar() {
  const links: Array<[string, string]> = [
    ['#ferramentas', 'Ferramentas'],
    ['#operacao', 'Operação'],
    ['#planos', 'Planos'],
    ['#demo', 'Demo'],
    ['#faq', 'FAQ'],
  ]

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      const a = target?.closest('a[href^="#"]') as HTMLAnchorElement | null
      if (!a) return
      const href = a.getAttribute('href')
      if (href && href.startsWith('#') && href.length > 1) {
        const el = document.querySelector(href)
        if (el) {
          e.preventDefault()
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 backdrop-blur bg-slate-950/70">
      <div className="container-xl h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-fuchsia-500 grid place-items-center">
            <span className="text-xs font-extrabold tracking-wide">RH</span>
          </div>
          <span className="font-semibold tracking-tight">rehab</span>
          <span className="ml-2 hidden sm:inline-flex items-center gap-1 text-xs rounded-full border border-cyan-500/40 px-2 py-0.5 text-cyan-300/90">
            IMT • LTV • Yield
          </span>
        </div>
        <nav className="hidden md:flex items-center gap-7 text-sm text-slate-300">
          {links.map(([href, label]) => (
            <a key={href} href={href} className="hover:text-white transition-transform duration-200 hover:scale-105">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a href="#planos" className="px-4 py-2 text-sm rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 text-white font-medium shadow-lg shadow-fuchsia-500/10 transition-transform duration-200 hover:scale-105 hover:shadow-cyan-500/30">Começar</a>
          <a href="/login" className="px-4 py-2 text-sm rounded-xl border border-white/15 hover:border-white/30 transition-transform duration-200 hover:scale-105 hover:shadow-lg hover:shadow-cyan-500/20">Entrar</a>
        </div>
      </div>
    </header>
  )
}
