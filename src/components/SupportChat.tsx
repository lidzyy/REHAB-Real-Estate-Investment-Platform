import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { apiFetch, ApiError } from '@/lib/http'

type ChatMessage = { role: 'user' | 'assistant'; content: string }

export default function SupportChat() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      role: 'assistant',
      content:
        'Olá! Estou em modo demonstração — partilha a tua dúvida e encaminhamos para a equipa humana. Para algo urgente, envia email para suporte@rehab.pt.'
    }
  ])
  const [ticketId, setTicketId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const canSend = useMemo(() => draft.trim().length > 0 && !pending, [draft, pending])

  useEffect(() => {
    if (!open) return
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [messages, open])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!canSend) return

    const content = draft.trim()
    const userMessage: ChatMessage = { role: 'user', content }
    const nextMessages: ChatMessage[] = [...messages, userMessage]
    setDraft('')
    setPending(true)
    setMessages(nextMessages)
    setError(null)

    try {
      const data = await apiFetch<{ message: ChatMessage; ticketId?: string }>('/api/support/chat', {
        method: 'POST',
        body: { messages: nextMessages.slice(-10) },
        retries: 1
      })

      if (!data?.message?.content) {
        throw new Error('Resposta vazia do suporte')
      }
      const role: ChatMessage['role'] = data.message.role === 'user' ? 'user' : 'assistant'
      setMessages(prev => [...prev, { role, content: String(data.message.content) }])
      setTicketId(data.ticketId ?? null)
    } catch (err: any) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError(err?.message || 'Falha no suporte automático')
      }
      setTicketId(null)
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: 'Não foi possível responder agora. Tenta novamente ou contacta a equipa humana.' },
      ])
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        className="rounded-full bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-slate-900/50 transition hover:scale-[1.02]"
      >
        {open ? 'Fechar suporte' : 'Falar com suporte'}
      </button>

      {open && (
        <div className="w-80 rounded-3xl border border-white/10 bg-slate-950/95 p-4 text-sm text-slate-100 shadow-[0_20px_50px_rgba(15,23,42,0.45)] backdrop-blur">
          <div ref={scrollRef} className="mb-3 h-64 space-y-3 overflow-y-auto pr-1">
            {messages.map((msg, idx) => (
              <div
                key={`${idx}-${msg.role}`}
                className={msg.role === 'assistant'
                  ? 'max-w-[85%] rounded-2xl bg-white/5 px-3 py-2 text-slate-200'
                  : 'ml-auto max-w-[85%] rounded-2xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-3 py-2 text-white'}
              >
                {msg.content}
              </div>
            ))}
            {pending && (
              <div className="rounded-2xl bg-white/5 px-3 py-2 text-xs text-slate-300">
                A escrever…
              </div>
            )}
            {error && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              value={draft}
              onChange={e => setDraft(e.target.value)}
              placeholder="Escreve a tua dúvida…"
              className="flex-1 rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/60"
            />
            <button
              type="submit"
              disabled={!canSend}
              className="rounded-xl bg-cyan-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Enviar
            </button>
          </form>
          {ticketId && (
            <div className="mt-3 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-[11px] text-cyan-100">
              Ticket registado: <span className="font-semibold">{ticketId}</span>. A equipa vai contactar-te por email em breve.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
