import { comedy, games, music, year, type Night } from '../data/shows'
import PageShell from './PageShell'

const Sure = ({ n }: { n: Night }) => (n.check ? <em className="sure">sure?</em> : null)

function Listings({ title, nights }: { title: string; nights: Night[] }) {
  return (
    <div className="nights">
      <h2 className="slab">{title}</h2>
      <ul>
        {nights.map((n) => (
          <li key={n.date}>
            <span className="d">{n.date}</span>
            <span>
              <b>{n.name}</b> {n.venue} <Sure n={n} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** /shows: unlinked and noindex until the `check` nights are confirmed. */
export default function Shows() {
  return (
    <PageShell>
      <section className="sec" id="shows" style={{ paddingTop: 64 }}>
        <h1>
          <span className="vh">Shows</span>
          <img src="/zine/art/shows.webp" alt="" style={{ width: 'min(84vw,700px)', transform: 'rotate(-2deg)' }} />
        </h1>
        <p className="hand big">Where I was in {year}.</p>
        <ul className="stubs">
          {music.map((n) => (
            <li className="stub" key={n.date}>
              <b>{n.name}</b>
              {n.venue} <Sure n={n} />
              <i>{n.date}</i>
            </li>
          ))}
        </ul>
        <div className="also-nights">
          <Listings title="Ball games" nights={games} />
          <Listings title="Comedy" nights={comedy} />
        </div>
      </section>
    </PageShell>
  )
}
