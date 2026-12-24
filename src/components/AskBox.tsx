import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MAX_CHARS, SUGGESTIONS } from '../agent/constants'
import { useAgent } from '../agent/context'

/** The full, explained version of the agent. The panel behind the Ask button shares its conversation. */
export default function AskBox() {
  const { messages, loading, error, ask, clear } = useAgent()
  const [input, setInput] = useState('')
  const listRef = useRef<HTMLDivElement>(null)

  // Scroll the message list itself, never the page.
  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages.length, loading])

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const q = input
    setInput('')
    void ask(q)
  }

  return (
    <div className="askbox">
      {messages.length === 0 ? (
        <div className="sugg">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" onClick={() => void ask(s)} disabled={loading}>{s}</button>
          ))}
        </div>
      ) : (
        <div ref={listRef} className="log" aria-live="polite">
          {messages.map((m, i) => (
            <p key={i} className={m.role}>{m.content}</p>
          ))}
          {loading && <p className="wait">Thinking…</p>}
        </div>
      )}
      {error && <p role="alert" className="err">{error}</p>}
      <form onSubmit={onSubmit}>
        <label className="vh" htmlFor="ask-input">Ask a question about Michael&apos;s work</label>
        <input
          id="ask-input"
          value={input}
          onChange={(e) => setInput(e.target.value.slice(0, MAX_CHARS))}
          placeholder="Ask about the projects"
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="submit" disabled={loading || !input.trim()}>Ask</button>
      </form>
      <p className="fine">
        An AI that answers only from <a href="/brief.md">this written brief</a>, says so when it does not know, and never
        names customers. It can be wrong.
        {messages.length > 0 && <> <button type="button" onClick={clear}>Clear the conversation</button></>}
      </p>
    </div>
  )
}
