import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { MAX_CHARS, SUGGESTIONS } from '../agent/constants'
import { useAgent } from '../agent/context'

const PLACEHOLDERS = [
  'Ask what Michael has built',
  'Ask how the plugin is secured',
  'Ask which AI tools and models',
  'Ask anything. Dodgers welcome',
]

/**
 * The agent, always one tap away: a floating bar pinned to the bottom of every page that expands into a
 * conversation panel. It steps aside while the full "Ask the agent" section is on screen.
 */
export default function AgentDock() {
  const { messages, loading, error, open, setOpen, ask, clear } = useAgent()
  const [input, setInput] = useState('')
  // False on the server and during hydration, true afterwards: no setState-in-effect needed.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
  const [sectionVisible, setSectionVisible] = useState(false)
  const [ph, setPh] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()

  // Step aside while the full Ask section is mostly on screen.
  useEffect(() => {
    const el = document.getElementById('ask')
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => setSectionVisible(e.isIntersecting && (e.intersectionRatio > 0.25 || e.intersectionRect.height > window.innerHeight * 0.45)),
      { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [mounted])

  // Rotating placeholder while idle.
  useEffect(() => {
    if (reduce) return
    const t = setInterval(() => setPh((i) => (i + 1) % PLACEHOLDERS.length), 4200)
    return () => clearInterval(t)
  }, [reduce])

  // Esc or a click elsewhere collapses the panel; "/" jumps to the bar from anywhere.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
      const t = e.target as HTMLElement | null
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    function onPointer(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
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
    if (open && el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' })
  }, [open, messages.length, loading, reduce])

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const q = input
    if (!q.trim() || loading) return
    setInput('')
    setOpen(true)
    void ask(q)
  }

  if (!mounted) return null
  const spring = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 380, damping: 34 }

  return (
    <AnimatePresence>
      {!sectionVisible && (
        <motion.div
          ref={rootRef}
          initial={reduce ? false : { y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { y: 90, opacity: 0 }}
          transition={spring}
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-[var(--color-paper)] via-[var(--color-paper)]/80 to-transparent pt-10 dark:from-[var(--color-paper-dark)] dark:via-[var(--color-paper-dark)]/80"
          role="region"
          aria-label="Ask the agent"
        >
          <div className="pointer-events-auto mx-auto w-full max-w-2xl px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <AnimatePresence>
              {open && (
                <motion.div
                  key="panel"
                  initial={reduce ? false : { opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
                  transition={spring}
                  className="mb-2 flex max-h-[min(55dvh,26rem)] origin-bottom flex-col overflow-hidden border-2 border-[var(--color-ink)] bg-[var(--color-paper)] shadow-[4px_4px_0_var(--color-ink)] dark:border-[#3a3a3a] dark:bg-[#1a1a1a] dark:shadow-[4px_4px_0_#000]"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-dashed border-[var(--color-ink)]/40 px-3 py-1.5 dark:border-[#3a3a3a]">
                    <p className="font-mono text-[10px] uppercase tracking-wide text-[var(--color-ink-soft)] dark:text-[#8a8a8a]">
                      AI · answers from a written brief · can be wrong
                    </p>
                    <div className="flex shrink-0 items-center gap-3">
                      {messages.length > 0 && (
                        <button
                          type="button"
                          onClick={clear}
                          className="font-mono text-[10px] font-bold uppercase tracking-wide underline underline-offset-2 hover:text-[var(--color-hot)] dark:text-[#ececec]"
                        >
                          Clear
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setOpen(false)}
                        aria-label="Collapse conversation"
                        className="text-base leading-none hover:text-[var(--color-hot)] dark:text-[#ececec]"
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  <div ref={listRef} className="space-y-2 overflow-y-auto p-3" aria-live="polite">
                    {messages.length === 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {SUGGESTIONS.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => void ask(s)}
                            disabled={loading}
                            className="border border-[var(--color-ink)] px-2.5 py-1.5 text-left text-xs font-bold transition hover:bg-[var(--color-ink)] hover:text-[var(--color-paper)] disabled:opacity-50 dark:border-[#3a3a3a] dark:text-[#ececec] dark:hover:bg-[#ececec] dark:hover:text-[var(--color-ink)]"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    ) : (
                      messages.map((m, i) => (
                        <div
                          key={i}
                          className={`whitespace-pre-wrap border-l-4 px-3 py-1.5 text-sm leading-relaxed ${
                            m.role === 'user'
                              ? 'border-[var(--color-hot)] font-bold'
                              : 'border-[var(--color-ink)] text-[var(--color-ink-soft)] dark:border-[#3a3a3a] dark:text-[#c9c9c9]'
                          }`}
                        >
                          {m.content}
                        </div>
                      ))
                    )}
                    {loading && <p className="px-3 font-mono text-xs text-[var(--color-ink-soft)] dark:text-[#8a8a8a]">Thinking…</p>}
                    {error && (
                      <p role="alert" className="px-1 text-sm font-bold text-[var(--color-hot)]">
                        {error}
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <form
              onSubmit={onSubmit}
              className="flex items-stretch border-2 border-[var(--color-ink)] bg-[var(--color-paper)] shadow-[4px_4px_0_var(--color-hot)] dark:border-[#ececec] dark:bg-[#1a1a1a]"
            >
              <span
                aria-hidden
                className="flex shrink-0 items-center gap-1.5 bg-[var(--color-ink)] px-2.5 font-display text-[11px] tracking-wide text-[var(--color-paper)] dark:bg-[#ececec] dark:text-[var(--color-ink)]"
              >
                <span className="h-2 w-2 bg-[var(--color-hot)]" />
                ASK
              </span>
              <label className="sr-only" htmlFor="dock-input">
                Ask the agent about Michael&apos;s work
              </label>
              <input
                id="dock-input"
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, MAX_CHARS))}
                onFocus={() => setOpen(true)}
                placeholder={PLACEHOLDERS[ph]}
                autoComplete="off"
                enterKeyHint="send"
                className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base outline-none placeholder:text-sm placeholder:text-[var(--color-ink-soft)]/70 dark:text-[#ececec] dark:placeholder:text-[#8a8a8a]"
              />
              <kbd className="hidden items-center px-2 font-mono text-[10px] text-[var(--color-ink-soft)] sm:flex dark:text-[#8a8a8a]" aria-hidden>
                /
              </kbd>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setOpen(!open)}
                  aria-expanded={open}
                  aria-label={open ? 'Collapse conversation' : 'Show conversation'}
                  className="shrink-0 border-l border-[var(--color-ink)]/30 px-3 font-mono text-xs font-bold hover:text-[var(--color-hot)] dark:border-[#3a3a3a] dark:text-[#ececec]"
                >
                  {open ? '▾' : `▴ ${Math.ceil(messages.length / 2)}`}
                </button>
              )}
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send"
                className="shrink-0 bg-[var(--color-hot)] px-4 text-lg font-bold text-[var(--color-paper)] transition hover:brightness-110 disabled:opacity-40"
              >
                →
              </button>
            </form>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
