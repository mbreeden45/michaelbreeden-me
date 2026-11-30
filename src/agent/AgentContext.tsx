import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { EMAIL } from '../data/site'
import { MAX_CHARS, type Msg } from './constants'
import { AgentCtx } from './context'

/** One conversation shared by the floating dock and the Ask section. Nothing is stored. */
export function AgentProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Msg[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const busy = useRef(false)
  const history = useRef<Msg[]>([])

  const ask = useCallback(async (text: string) => {
    const question = text.trim().slice(0, MAX_CHARS)
    if (!question || busy.current) return
    busy.current = true
    const next: Msg[] = [...history.current, { role: 'user', content: question }]
    history.current = next
    setMessages(next)
    setError('')
    setLoading(true)
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 45_000)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next }),
        signal: ctrl.signal,
      })
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string }
      if (res.ok && data.reply) {
        history.current = [...next, { role: 'assistant', content: data.reply }]
        setMessages(history.current)
      } else if (res.status === 503 || data.error === 'not_configured') {
        setError(`The agent is not switched on yet. Email me instead: ${EMAIL}`)
      } else if (res.status === 429) {
        setError(`That is a lot of questions at once. Give it a few minutes, or email me: ${EMAIL}`)
      } else if (res.status === 400) {
        setError('That conversation got too long. Clear it and ask again.')
      } else {
        setError(`Something went wrong. Try again, or email me: ${EMAIL}`)
      }
    } catch {
      setError(`Something went wrong. Try again, or email me: ${EMAIL}`)
    } finally {
      clearTimeout(timer)
      busy.current = false
      setLoading(false)
    }
  }, [])

  const clear = useCallback(() => {
    history.current = []
    setMessages([])
    setError('')
  }, [])

  const value = useMemo(() => ({ messages, loading, error, open, setOpen, ask, clear }), [messages, loading, error, open, ask, clear])
  return <AgentCtx.Provider value={value}>{children}</AgentCtx.Provider>
}
