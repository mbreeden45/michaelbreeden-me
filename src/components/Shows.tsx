import type { CSSProperties } from 'react'
import PageShell from './PageShell'

/** /shows: unlinked and noindex until there are real photos and stubs. */
export default function Shows() {
  return (
    <PageShell>
      <section className="sec" style={{ paddingTop: '64px' }} id="shows">
  <h1><span className="vh">Shows</span><img src="/zine/art/shows.webp" alt="" style={{ width: 'min(84vw,700px)', transform: 'rotate(-2deg)' }} loading="lazy" /></h1>
  <p className="hand" style={{ fontSize: '27px', marginTop: '20px' }}>Placeholder. My photos and ticket stubs go here.</p>
  <div className="pics"><div className="ph" style={{ '--x': '34%' } as CSSProperties}><span>photo: band, venue, year</span></div><div className="ph" style={{ '--x': '62%' } as CSSProperties}><span>photo</span></div><div className="ph" style={{ '--x': '48%' } as CSSProperties}><span>photo</span></div></div>
  <div className="stubs"><div className="stub">Date<b>Band name</b>Venue, city<i>STUB</i></div><div className="stub">Date<b>Band name</b>Venue, city<i>STUB</i></div><div className="stub">Date<b>Band name</b>Venue, city<i>STUB</i></div></div>
</section>
    </PageShell>
  )
}
