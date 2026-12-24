/** Page one: the name, the face, and what he does. */
export default function Cover() {
  return (
    <header className="cover"><div className="cv">
  <img className="abs palms" src="/zine/art/palms.webp" alt="" width={1200} height={1200} />
  <p className="abs hand t1">Los Angeles, Calif.</p>
  <p className="abs hand t2">All ages. <br />No cover.</p>
  <h1 className="vh">Michael Breeden</h1>
  <img className="abs mi" src="/zine/art/michael.webp" alt="" width={1500} height={398} fetchPriority="high" />
  <img className="abs br" src="/zine/art/breeden.webp" alt="" width={1500} height={389} fetchPriority="high" />
  <img className="abs me" src="/zine/art/me.webp" alt="Photocopied cutout of Michael Breeden, smiling in an LA cap" width={1400} height={1382} fetchPriority="high" />
  <p className="abs hand s b job">Solution Design Architect at Slack</p>
  <p className="abs hand with">with<br />Slackbot<br />MCP and<br />Salesforce</p>
  <p className="abs sten head"><span className="s">Customer call to</span> <span className="s k b">working demo</span> <span className="s c">the same day</span></p>
  <p className="abs lede">I build working Slackbot, MCP and Salesforce proofs for enterprise customers, then hand them off with the evidence. Three of my last six went from first call to demo in a day.</p>
  <nav className="abs slab go" aria-label="Main"><a className="s" href="#contents">See what's inside</a><a className="s b" href="mailto:michael@michaelbreeden.me">Email me</a><a className="s c" href="/Michael-Breeden-Resume.pdf">Résumé</a></nav>
  <img className="crease p" src="/zine/art/crease-p.webp" alt="" /><img className="crease l" src="/zine/art/crease-l.webp" alt="" />
</div></header>
  )
}
