import React, { useEffect, useRef, useState } from 'react'

export type ProfileMenuItem = {
  label: string
  href?: string
  onClick?: () => void | Promise<void>
}

export default function ProfileMenu({
  displayName,
  avatarUrl,
  items,
  className = '',
}: {
  displayName: string
  avatarUrl?: string
  items: ProfileMenuItem[]
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const initials = displayName.trim().charAt(0).toUpperCase() || 'U'

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!open) return
      const target = event.target as Node | null
      if (menuRef.current && target && !menuRef.current.contains(target)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [])

  async function handleAction(item: ProfileMenuItem) {
    try {
      if (item.onClick) {
        await item.onClick()
      }
    } finally {
      setOpen(false)
    }
  }

  const containerClass = ['relative z-30 inline-flex shrink-0 items-center', className].filter(Boolean).join(' ')
  const buttonClass = [
    'flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/5 text-sm font-semibold text-white shadow-lg shadow-slate-900/40',
    'transition-transform duration-200 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/10',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950',
    open ? 'border-cyan-400/60' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={containerClass} ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={buttonClass}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Abrir menu de perfil"
      >
        {avatarUrl ? (
          <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          initials
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-4 w-64 max-w-[90vw] rounded-2xl border border-white/10 bg-slate-950/95 p-4 shadow-2xl backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-white/5 text-xs font-semibold uppercase text-white/80">
              {avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : initials}
            </div>
            <div className="text-xs uppercase tracking-wide text-slate-400">{displayName}</div>
          </div>
          <div className="mt-3 h-px bg-white/10" />
          <nav className="mt-3 flex flex-col gap-1 text-sm text-slate-200">
            {items.map((item, idx) => {
              const key = `${item.label}-${idx}`
              if (item.href && !item.onClick) {
                return (
                  <a
                    key={key}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="w-full rounded-lg px-3 py-2 text-left transition hover:bg-white/10"
                  >
                    {item.label}
                  </a>
                )
              }

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleAction(item)}
                  className="w-full rounded-lg px-3 py-2 text-left transition hover:bg-white/10"
                >
                  {item.label}
                </button>
              )
            })}
          </nav>
        </div>
      )}
    </div>
  )
}
