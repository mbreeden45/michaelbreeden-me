import type { Feature } from '../../data/zine'

/** The typed sheet taped beside a flyer: what was wrong, what was delivered, why it matters. */
export default function Facts({ feature: f }: { feature: Feature }) {
  return (
    <div className="facts">
      <p className="for">{f.client}</p>
      <h2>{f.title}</h2>
      <dl>
        <dt>The problem</dt>
        <dd>{f.problem}</dd>
        <dt>What I delivered</dt>
        <dd>{f.delivered}</dd>
      </dl>
      <dl className="win">
        <dt>Why it matters</dt>
        <dd>{f.matters}</dd>
      </dl>
      <div className="st">
        {f.watch ? <a href={f.watch.url}>{f.watch.label}</a> : <span>{f.status}</span>}
        <a className="btn" href={`/work/${f.slug}`} aria-label={`Read the write-up: ${f.title}`}>Read the write-up</a>
      </div>
    </div>
  )
}
