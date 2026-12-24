import { Fragment, useEffect, type ReactNode } from 'react'
import { experience } from '../../data/experience'
import { offers } from '../../data/offers'
import { badges, personalProjects, skills, stats, statsNote } from '../../data/projects'
import { EMAIL, GITHUB, LINKEDIN } from '../../data/site'
import { alsoPlaying, features, toc, tour } from '../../data/zine'
import { startZine } from '../../zineView'
import Footer from '../Footer'
import AskBox from '../AskBox'
import Bar from './Bar'
import Cover from './Cover'
import Facts from './Facts'
import Poster from './Poster'
import Tapes from './Tapes'

const FACES = ['slab', 'sten', 'cond']
const order = toc.flatMap((g) => g.rows.map((r) => r.id))

function Contents() {
  return (
    <section className="toc" id="contents">
      <h2>
        <span className="vh">Contents</span>
        <img src="/zine/art/contents.webp" alt="" style={{ width: 'min(84vw,560px)', transform: 'rotate(-1.5deg)' }} width={1400} height={291} />
      </h2>
      <div className="quick">
        <p className="hand">Hiring? Start here.</p>
        <p className="slab">
          <a className="s" href="#one-button">Best example</a> <a className="s b" href="#experience">Experience</a>{' '}
          <a className="s c" href="/Michael-Breeden-Resume.pdf">Résumé</a>
        </p>
      </div>
      {toc.map((g) => (
        <Fragment key={g.heading}>
          <h3 className="hand">{g.heading}</h3>
          <ol>
            {g.rows.map((r) => {
              const n = order.indexOf(r.id)
              return (
                <li key={r.id}>
                  <a href={`#${r.id}`}>
                    <b className="n">{n + 1}</b>
                    <span>
                      <span className={`${FACES[n % 3]} tt`}>{r.title}</span>
                      <span className="ln">{r.line}</span>
                    </span>
                    {r.stamp && <em className={r.done ? 'y' : undefined}>{r.stamp}</em>}
                  </a>
                </li>
              )
            })}
          </ol>
        </Fragment>
      ))}
    </section>
  )
}

function AlsoPlaying() {
  return (
    <section className="also">
      <h2>
        Also playing <span>2 more builds</span>
      </h2>
      <div className="cols two">
        {alsoPlaying.map((p, i) => (
          <article key={p.slug}>
            <h3 className={i ? 'sten' : 'slab'}>{p.title}</h3>
            <p className="t4"><b>The problem</b>{p.problem}</p>
            <p className="t4"><b>What I delivered</b>{p.delivered}</p>
            <p className="t4 w"><b>Why it matters</b>{p.matters}</p>
            <p className="sts">{p.status} <a href={`/work/${p.slug}`}>write-up</a></p>
          </article>
        ))}
      </div>
    </section>
  )
}

function Road() {
  return (
    <section className="sec">
      <div className="road">
        <h2>
          <span className="vh">Experience</span>
          <img src="/zine/art/ontheroad.webp" alt="" style={{ width: 'min(100%,620px)', marginBottom: 20 }} loading="lazy" />
        </h2>
        <p className="hand big">10+ years of enterprise delivery</p>
        {experience.map((e) => {
          const t = tour[e.company]
          return (
            <div className="r" key={e.company}>
              <h3 className="v">{t.venue}</h3>
              <p className="y">{t.years}</p>
              <div className="tx">
                <p>{t.line}</p>
                <details>
                  <summary>Full details</summary>
                  {e.roles.map((r) => (
                    <div key={r.title}>
                      <h4>{r.title}, {r.dates}</h4>
                      <ul>{r.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
                    </div>
                  ))}
                </details>
              </div>
            </div>
          )
        })}
        <p className="kit"><b>Gear:</b> {skills.join(', ')}.</p>
        <p className="slab" style={{ fontSize: 19, marginTop: 20 }}><a href="/Michael-Breeden-Resume.pdf">Full résumé (PDF)</a></p>
      </div>
    </section>
  )
}

function Classifieds() {
  return (
    <section className="sec">
      <div className="ads">
        <h2>
          <span className="vh">What I can help with</span>
          <img src="/zine/art/classifieds.webp" alt="" style={{ width: 'min(100%,640px)' }} width={1500} height={262} loading="lazy" />
        </h2>
        <p className="hand big">What I can help with. Each one has something you can check.</p>
        <ul>
          {offers.map((o, i) => (
            <li key={o.title}>
              <h3 className={FACES[(i + 1) % 3]}>{o.title}</h3>
              <p>{o.body}</p>
              <p className="proof"><b>Proof:</b> {o.evidence}</p>
            </li>
          ))}
        </ul>
        <p style={{ marginTop: 24 }}><a className="btn" href={`mailto:${EMAIL}`}>Start a conversation</a></p>
      </div>
    </section>
  )
}

function Community() {
  return (
    <section className="sec duo">
      <div className="scene">
        <h2>ALStogether</h2>
        <p>
          I co-founded this community for people living with ALS, their caregivers and supporters, and I run its Slack:
          setup, moderation, onboarding and help getting started. It is the same skill set I use at work, pointed at a
          cause I care about.
        </p>
        <p className="slab" style={{ fontSize: 18, marginTop: 14 }}><a href="https://www.alstogether.org/">alstogether.org</a></p>
      </div>
      <div>
      <div className="pass">
        <h2><span className="vh">Certifications: </span>All access</h2>
        <p className="hand" style={{ fontSize: 25, margin: '4px 0 12px' }}>Michael Breeden</p>
        <ul>
          {badges.map((b) => <li key={b}>{b}</li>)}
          <li>Agentblazer {stats[4].num}, 2026</li>
          <li>Trailhead: {stats[0].num} badges, {stats[1].num} points, {stats[3].num} Ranger</li>
        </ul>
      </div>
      <p className="fine">{statsNote}</p>
      </div>
    </section>
  )
}

function Ask() {
  return (
    <section className="sec letters">
      <h2>
        <span className="vh">Letters: ask the agent</span>
        <img src="/zine/art/letters.webp" alt="" style={{ width: 'min(78vw,520px)', transform: 'rotate(-2deg)' }} width={1300} height={313} loading="lazy" />
      </h2>
      <p className="hand big">Write in. It writes back.</p>
      <AskBox />
      <p className="more">
        <a className="btn y" href="/ai">How I work with AI</a> <a className="btn y" href="/ai#faq">Common questions</a>
      </p>
    </section>
  )
}

const TABS = [1, 1, 0, 1, 1, 1, 1, 0, 1, 1]

function Contact() {
  return (
    <section className="sec">
      <div className="tear">
        <div className="in">
          <h2>
            <span className="vh">Need a demo? Contact</span>
            <img src="/zine/art/needademo.webp" alt="" style={{ width: '100%', transform: 'rotate(-1deg)' }} loading="lazy" />
          </h2>
          <p style={{ fontSize: 18, marginTop: 18, maxWidth: '46ch' }}>Bring a problem. I will bring something that works. Email me, or take a tab.</p>
          <p className="slab links">
            <a href={`mailto:${EMAIL}`}>Email</a>
            <a href={LINKEDIN}>LinkedIn</a>
            <a href={GITHUB}>GitHub</a>
          </p>
        </div>
        <div className="tabs">
          {TABS.map((t, i) =>
            t ? (
              <a key={i} href={`mailto:${EMAIL}`} tabIndex={i ? -1 : undefined} aria-hidden={i ? true : undefined}>
                michael@<br />michaelbreeden.me
              </a>
            ) : (
              <span key={i} className="gone" />
            ),
          )}
        </div>
      </div>
    </section>
  )
}

const pages: Record<string, { title: string; body: ReactNode }> = {
  ...Object.fromEntries(
    features.map((f, i) => [
      f.id,
      {
        title: f.nav,
        body: (
          <article className={`job-row${i % 2 ? ' alt' : ''}`}>
            <Poster slug={f.slug} />
            <Facts feature={f} />
          </article>
        ),
      },
    ]),
  ),
  'also-playing': { title: 'Also playing', body: <AlsoPlaying /> },
  'demo-tapes': { title: 'Demo tapes', body: <Tapes projects={personalProjects} /> },
  experience: { title: 'Experience', body: <Road /> },
  help: { title: 'What I can help with', body: <Classifieds /> },
  community: { title: 'Community and certs', body: <Community /> },
  ask: { title: 'Ask me anything', body: <Ask /> },
  contact: { title: 'Contact', body: <Contact /> },
}

/** The home page: a cover, a contents list, then one page at a time (or everything stacked, if that is how you read). */
export default function Zine() {
  useEffect(() => startZine(), [])
  return (
    <>
      <main id="zine">
        <div className="pg on" id="cover" data-t="Cover" tabIndex={-1}>
          <Cover />
          <Contents />
        </div>
        {order.map((id, i) => {
          const next = order[i + 1]
          return (
            <div className="pg" id={id} data-t={pages[id].title} tabIndex={-1} key={id}>
              {pages[id].body}
              {next && <p className="nextup"><a href={`#${next}`}>Next: {pages[next].title}</a></p>}
            </div>
          )
        })}
      </main>
      <Footer home />
      <Bar home />
    </>
  )
}
