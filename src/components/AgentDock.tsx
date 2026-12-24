import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { MAX_CHARS, SUGGESTIONS } from '../agent/constants'
import { useAgent } from '../agent/context'

const PHONE = '(max-width: 639px)'

function useIsPhone() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(PHONE)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => window.matchMedia(PHONE).matches,
    () => false,
  )
}

/**
 * The agent's conversation panel, opened from the Ask button in the page bar or with "/".
 * On a phone it is a full-screen sheet that tracks the keyboard; elsewhere it sits above the bar.
 */
export default function AgentDock() {
  const { messages, loading, error, open, setOpen, ask, clear } = useAgent()
  const [input, setInput] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const phone = useIsPhone()
  const sheet = phone && open
  const [vv, setVv] = useState<{ h: number; top: number } | null>(null)

  // Phone sheet: lock page scroll and track the visible viewport (keyboard).
  useEffect(() => {
    if (!sheet) return
    const scrollY = window.scrollY
    const b = document.body.style
    const prev = { position: b.position, top: b.top, width: b.width }
    b.position = 'fixed'
    b.top = `-${scrollY}px`
    b.width = '100%'
    const v = window.visualViewport
    const sync = () => v && setVv({ h: v.height, top: v.offsetTop })
    sync()
    v?.addEventListener('resize', sync)
    v?.addEventListener('scroll', sync)
    return () => {
      b.position = prev.position
      b.top = prev.top
      b.width = prev.width
      window.scrollTo({ top: scrollY, behavior: 'instant' })
      v?.removeEventListener('resize', sync)
      v?.removeEventListener('scroll', sync)
    }
  }, [sheet])

  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true })
  }, [open, phone])

  // Esc or a click elsewhere closes the panel; "/" opens it from anywhere.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
      const t = e.target as HTMLElement | null
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        setOpen(true)
      }
    }
    function onPointer(e: PointerEvent) {
      const t = e.target as Element
      if (window.matchMedia(PHONE).matches || t.closest('[data-ask]')) return
      if (rootRef.current && !rootRef.current.contains(t)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [setOpen])

  // Scroll the panel's own list to the newest message (never the page).
  useEffect(() => {
    const el = listRef.current
    if (open && el) el.scrollTo({ top: el.scrollHeight })
  }, [open, messages.length, loading])

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const q = input
    if (!q.trim() || loading) return
    setInput('')
    void ask(q)
  }

  if (!open) return null
  const body = (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal={phone || undefined}
      aria-label="Ask the agent"
      className={phone ? 'dock phone' : 'dock'}
      style={phone ? { top: vv?.top ?? 0, height: vv?.h ?? '100dvh' } : undefined}
    >
      <div className="top">
        <div>
          <p className="slab">Ask the agent</p>
          <p className="fine">AI, answers from a written brief, can be wrong</p>
        </div>
        {messages.length > 0 && <button type="button" className="clear" onClick={clear}>Clear</button>}
        <button type="button" className="x" onClick={() => setOpen(false)} aria-label="Close">×</button>
      </div>
      <div ref={listRef} className="log" aria-live="polite">
        {messages.length === 0 ? (
          <div className="sugg">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => void ask(s)} disabled={loading}>{s}</button>
            ))}
          </div>
        ) : (
          messages.map((m, i) => <p key={i} className={m.role}>{m.content}</p>)
        )}
        {loading && <p className="wait">Thinking…</p>}
        {error && <p role="alert" className="err">{error}</p>}
      </div>
      <form onSubmit={onSubmit}>
        <label className="vh" htmlFor="dock-input">Ask the agent about Michael&apos;s work</label>
        <input
          id="dock-input"
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value.slice(0, MAX_CHARS))}
          placeholder="Ask anything. Dodgers welcome"
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="submit" disabled={loading || !input.trim()}>Ask</button>
      </form>
    </div>
  )
  return createPortal(phone ? <div className="dockbg">{body}</div> : body, document.body)
}
