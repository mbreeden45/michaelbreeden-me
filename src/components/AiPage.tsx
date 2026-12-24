import { aiAdvice, aiCards, aiQuote } from '../data/ai'
import { faq } from '../data/faq'
import PageShell from './PageShell'

/** /ai: how Michael works with AI, plus the common questions. */
export default function AiPage() {
  return (
    <PageShell>
      <section className="toc" id="ai">
        <h1>
          <span className="vh">How Michael Breeden works with AI, and common questions</span>
          <img src="/zine/art/gearlist.webp" alt="" style={{ width: 'min(84vw,600px)', transform: 'rotate(-1.5deg)' }} width={1400} height={310} />
        </h1>
        <p className="intro">How I work with AI: the tools, the models and the habits, in plain terms. The Ask button below can go deeper on any of it.</p>
        <div className="cards">
          {aiCards.map((c) => (
            <div key={c.title}>
              <h2 className="slab">{c.title}</h2>
              <p>{c.body}</p>
            </div>
          ))}
        </div>
        <blockquote className="hand">{aiQuote}</blockquote>
        <p className="intro">{aiAdvice}</p>
      </section>
      <section className="toc" id="faq">
        <h2 className="slab faqh">Common questions</h2>
        <div className="faq">
          {faq.map((f) => (
            <details key={f.q}>
              <summary><h3>{f.q}</h3></summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </PageShell>
  )
}
