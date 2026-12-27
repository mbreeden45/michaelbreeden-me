import { arenas, baseball, comedy, music, otherGames, parks, record, scene, total, year, type Night } from '../data/shows'
import PageShell from './PageShell'

const POSTER = '/zine/lineup-2026.png'

function Listings({ title, nights }: { title: string; nights: Night[] }) {
  return (
    <div className="nights">
      <h2 className="slab">{title}</h2>
      <ul>
        {nights.map((n) => (
          <li key={n.date}>
            <span className="d">{n.date}</span>
            <span>
              <b>{n.name}</b> {n.venue}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Stubs({ title, nights }: { title: string; nights: Night[] }) {
  return (
    <div className="stub-set">
      <h2 className="slab">{title}</h2>
      <ul className="stubs">
        {nights.map((n) => (
          <li className="stub" key={n.date}>
            <b>{n.name}</b>
            {n.with && <span className="openers">with {n.with.join(', ')}</span>}
            {n.venue}
            <i>{n.date}</i>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Scoreboard() {
  const la = record('Dodgers')
  const tor = record('Blue Jays')
  return (
    <div className="scores" id="baseball">
      <h2>
        <span className="vh">Baseball scoreboard</span>
        <img src="/zine/art/scoreboard.webp" alt="" style={{ width: 'min(84vw,640px)', transform: 'rotate(-1.2deg)' }} loading="lazy" />
      </h2>
      <p className="hand big">
        The Dodgers went {la.won} and {la.lost} with me there. I kept showing up.
      </p>
      <p className="aside">
        In all {la.won} wins they scored exactly 4 runs. The Blue Jays went {tor.won} and {tor.lost}, and it took me {tor.parks} different
        ballparks to see it.
      </p>
      <ul className="board">
        {baseball.map((g) => (
          <li key={g.date}>
            <p className="d">{g.date}</p>
            {[g.away, g.home].map(([team, runs], i) => (
              <p key={team} className={runs > (i ? g.away : g.home)[1] ? 'tm won' : 'tm'}>
                <span>{team}</span> <b>{runs}</b>
              </p>
            ))}
            <p className="pk">{g.park}</p>
          </li>
        ))}
        <li className="final">
          <p className="d">With me there</p>
          <p className="tm"><span>Dodgers</span> <b>{la.won}-{la.lost}</b></p>
          <p className="tm"><span>Blue Jays</span> <b>{tor.won}-{tor.lost}</b></p>
          <p className="pk">Wins and losses</p>
        </li>
      </ul>
    </div>
  )
}

/** /shows: a separate corner of the site, linked only from the footer. */
export default function Shows() {
  return (
    <PageShell>
      <section className="sec" id="shows" style={{ paddingTop: 64 }}>
        <div className="top-bill">
          <div>
            <h1>
              <span className="vh">Shows</span>
              <img src="/zine/art/shows.webp" alt="" style={{ width: 'min(84vw,620px)', transform: 'rotate(-2deg)' }} />
            </h1>
            <p className="hand big">
              {total} events in {year}. More than one a week.
            </p>
            <p className="aside">
              {scene.length} of the {music.length} concerts were emo, pop punk, hardcore and their friends. The other {arenas.length} were arenas.
            </p>
            <dl className="tally">
              <div><dt>concerts</dt><dd>{music.length}</dd></div>
              <div><dt>baseball games</dt><dd>{baseball.length}</dd></div>
              <div><dt>ballparks</dt><dd>{parks}</dd></div>
              <div><dt>comedy nights</dt><dd>{comedy.length}</dd></div>
            </dl>
          </div>
          <a className="bill" href={POSTER} download="michael-breeden-2026-lineup.png">
            <img src="/zine/art/lineup-2026.webp" alt={`Poster: Michael Breeden, the ${year} lineup, every bill from that year with the openers included`} width={900} height={1288} />
            <span className="hand">Take a poster</span>
          </a>
        </div>
        <Stubs title="Emo, pop punk, hardcore and friends" nights={scene} />
        <Stubs title="Also, the arenas" nights={arenas} />
        <Scoreboard />
        <div className="also-nights">
          <Listings title="Football and soccer" nights={otherGames} />
          <Listings title="Comedy" nights={comedy} />
        </div>
      </section>
    </PageShell>
  )
}
