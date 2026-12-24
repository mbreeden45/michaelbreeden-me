import { customerProjects, type CustomerProject } from '../data/projects'
import { EMAIL } from '../data/site'
import { features } from '../data/zine'
import ArchDiagram from './ArchDiagram'
import PageShell from './PageShell'
import WorkList from './WorkList'
import Poster from './zine/Poster'

/** Link any URL inside a note. */
const linked = (n: string) =>
  n.split(/(https:\/\/\S+)/).map((part, i) =>
    /^https:\/\//.test(part) ? (
      <a key={i} href={part}>{part.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>
    ) : (
      part
    ),
  )

function Doc({ p }: { p: CustomerProject }) {
  return (
    <div className="doc">
      <h2>The need</h2>
      <p>{p.need}</p>
      <h2>What I built</h2>
      <p>{p.built}</p>
      <div className="diagram"><ArchDiagram name={p.diagram} /></div>
      <h2>How it works</h2>
      <ol>{p.howItWorks.map((h) => <li key={h}>{h}</li>)}</ol>
      <h2>What I learned, and what is not claimed</h2>
      <ul>{p.notes.map((n) => <li key={n}>{linked(n)}</li>)}</ul>
      <p className="kit"><b>Gear:</b> {p.stack.join(', ')}.</p>
    </div>
  )
}

export default function ProjectPage({ slug }: { slug: string }) {
  const p = customerProjects.find((x) => x.slug === slug)
  if (!p) return null
  // The four builds with a flyer on the home page keep it here.
  const feature = features.find((f) => f.slug === slug)

  return (
    <PageShell>
      <article>
        <div className={feature ? 'job-row' : 'job-row solo'}>
          {feature && <Poster slug={slug} />}
          <div className="facts">
            <p className="for">{feature?.client ?? p.tag}</p>
            <h1>{p.title}</h1>
            <p className="lead">{p.why}</p>
            <dl className="pair">
              <div><dt>Status</dt><dd>{p.status}</dd></div>
              <div><dt>{p.timeLabel}</dt><dd>{p.buildTime}</dd></div>
            </dl>
            {p.watch && <div className="st"><a className="btn" href={p.watch.url}>{p.watch.label}</a></div>}
          </div>
        </div>
        <Doc p={p} />
      </article>
      <section className="toc">
        <h2 className="hand">More work</h2>
        <WorkList projects={customerProjects.filter((x) => x.slug !== slug)} />
        <p className="after">
          Want to talk about something like this? <a href={`mailto:${EMAIL}`}>Get in touch</a> or <a href="/#ask">ask the agent</a>.
        </p>
      </section>
    </PageShell>
  )
}
