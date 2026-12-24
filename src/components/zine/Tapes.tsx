import type { PersonalProject } from '../../data/projects'

/** Personal builds, as a photocopied screenshot with a cassette on top. */
export default function Tapes({ projects, full = false }: { projects: PersonalProject[]; full?: boolean }) {
  return (
    <section className="sec">
      <h2>
        <span className="vh">Demo tapes: personal builds</span>
        <img src="/zine/art/demo.webp" alt="" style={{ width: 'min(52vw,380px)', transform: 'rotate(-4deg)' }} loading="lazy" />
        <img src="/zine/art/tapes.webp" alt="" style={{ width: 'min(62vw,450px)', margin: '-10px 0 0 min(14vw,110px)', transform: 'rotate(1.5deg)' }} loading="lazy" />
      </h2>
      <p className="hand big">Apps I built on my own time. All live, all free to use.</p>
      <div className="tapes">
        {projects.map((p) => (
          <a className="tape" href={p.demoUrl} key={p.title}>
            <div className="jc"><img src={p.image} alt={p.imageAlt} width={900} height={563} loading="lazy" /></div>
            <div className="cs">
              <img src="/zine/art/cassette.webp" alt="" width={900} height={565} loading="lazy" />
              <h3>{p.label ?? p.title}</h3>
            </div>
            <p className="blurb">{full ? p.description : p.short}</p>
          </a>
        ))}
      </div>
      <p className="hand" style={{ fontSize: 21, marginTop: 34 }}>Tape won't play? Corporate VPNs love blocking new domains. Try it off the VPN.</p>
    </section>
  )
}
