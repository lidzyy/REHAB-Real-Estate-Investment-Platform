export default function Footer() {
  return (
    <footer id="contacto" className="py-10 border-t border-white/10">
      <div className="container-xl text-sm text-slate-400 flex flex-col md:flex-row items-center justify-between gap-4">
        <p>© {new Date().getFullYear()} rehab. Todos os direitos reservados.</p>
        <div className="flex items-center gap-4">
          <a href="#" className="hover:text-slate-200">Termos</a>
          <a href="#" className="hover:text-slate-200">Privacidade</a>
          <span className="flex items-center gap-2">comercial@rehab.io</span>
        </div>
      </div>
    </footer>
  )
}
