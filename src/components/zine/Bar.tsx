import { useAgent } from '../../agent/context'

/** The strip taped to the bottom of every page. On the home page zineView.ts drives the arrows, count and view switch. */
export default function Bar({ home = false }: { home?: boolean }) {
  const { open, setOpen, messages } = useAgent()
  return (
    <nav className="bar" id="bar" aria-label={home ? 'Zine pages' : 'Site'} hidden={home}>
      {home && (
        <>
          <button type="button" id="prev" className="arrow" aria-label="Previous page">←</button>
          <span id="where" aria-live="polite" />
          <button type="button" id="next" className="arrow" aria-label="Next page">→</button>
        </>
      )}
      <a href={home ? '#contents' : '/#contents'}>Contents</a>
      <a href="/Michael-Breeden-Resume.pdf">Résumé</a>
      <button type="button" className="askbtn" data-ask aria-expanded={open} aria-label="Ask the agent about Michael's work" onClick={() => setOpen(!open)}>
        Ask{messages.length > 0 ? ` (${Math.ceil(messages.length / 2)})` : ''}
      </button>
      <a className="wide" href={home ? '#contact' : '/#contact'}>Contact</a>
      {home && <button type="button" className="view wide" data-short>One long page</button>}
    </nav>
  )
}
