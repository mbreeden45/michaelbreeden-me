import type { CSSProperties } from 'react'

// The gig flyers. Everything is sized in cqw, so a flyer scales like a photocopy. Decorative: the text beside each one says it plainly.

function OneButton() {
  return (
    <div className="f a2" style={{ '--r': '1.46' } as CSSProperties} aria-hidden="true"><i className="staple" style={{ left: '14%', top: '2%', transform: 'rotate(-7deg)' }} /><i className="staple" style={{ right: '12%', top: '2.3%', transform: 'rotate(9deg)' }} /><div className="sheet">
    <p className="abs hand" style={{ left: '5cqw', top: '5cqw', fontSize: '7cqw', transform: 'rotate(-2deg)' }}>Someone from outside needs in?</p>
    <img className="abs" src="/zine/art/burst.webp" alt="" style={{ width: '70cqw', left: '36cqw', top: '11cqw' }} loading="lazy" />
    <img className="abs" src="/zine/art/one.webp" alt="" style={{ width: '48cqw', left: '3cqw', top: '13cqw', transform: 'rotate(-5deg)' }} loading="lazy" />
    <img className="abs" src="/zine/art/button.webp" alt="" style={{ width: '82cqw', left: '4cqw', top: '36cqw', transform: 'rotate(-3deg)' }} loading="lazy" />
    <div className="abs" style={{ left: '4.5cqw', top: '70cqw', width: '76cqw', padding: '3.4cqw 4.4cqw 2.6cqw', border: '1cqw solid var(--ink)', background: 'var(--paper)', transform: 'rotate(-1.6deg)' }}>
      <p className="cond" style={{ fontSize: '9.4cqw' }}>Door list</p>
      <p className="hand" style={{ fontSize: '7cqw', lineHeight: '1.24', marginTop: '1.6cqw' }}>Guest: found you<br />Slack Connect: found you<br />New: you pick, it explains</p></div>
    <p className="abs sten" style={{ right: '4cqw', bottom: '9cqw', fontSize: '13cqw', lineHeight: '.9', border: '1.3cqw solid', padding: '2.4cqw 2.6cqw 1.6cqw', transform: 'rotate(-7deg)', background: '#fff' }}>Shipped</p>
  </div></div>
  )
}

function SetList() {
  return (
    <div className="f pnk a1" style={{ '--r': '1.42' } as CSSProperties} aria-hidden="true"><i className="gaf" style={{ left: '-3%', top: '-1%', transform: 'rotate(-38deg)' }} /><i className="gaf" style={{ right: '-4%', top: '-.5%', transform: 'rotate(36deg)' }} /><div className="sheet">
    <p className="abs slab s k" style={{ left: '13cqw', top: '9cqw', fontSize: '5.6cqw', transform: 'rotate(-1.4deg)' }}>Before you walk in</p>
    <img className="abs" src="/zine/art/setlist.webp" alt="" style={{ width: '94cqw', left: '3cqw', top: '19cqw', transform: 'rotate(-2.5deg)' }} loading="lazy" />
    <p className="abs mark" style={{ left: '8cqw', top: '50cqw', fontSize: '8.1cqw', lineHeight: '1.36', whiteSpace: 'nowrap', transform: 'rotate(-1.5deg)' }}>1. Confirm account<br />2. Match contacts<br />3. Pull the numbers<br />4. Check pipeline<br />5. Write the brief</p>
    <p className="abs sten" style={{ right: '9cqw', bottom: '10cqw', fontSize: '13cqw', lineHeight: '.9', border: '1.3cqw solid', padding: '2.4cqw 2.6cqw 1.6cqw', transform: 'rotate(6deg)' }}>Shipped</p>
  </div></div>
  )
}

function Trivia() {
  return (
    <div className="f yel a3" style={{ '--r': '1.34' } as CSSProperties} aria-hidden="true"><i className="staple" style={{ left: '12%', top: '2%', transform: 'rotate(-7deg)' }} /><i className="staple" style={{ right: '15%', top: '2.3%', transform: 'rotate(9deg)' }} /><div className="sheet">
    <img className="abs" src="/zine/art/flag.webp" alt="" style={{ width: '118cqw', left: '-9cqw', top: '38cqw', transform: 'rotate(-7deg)' }} loading="lazy" />
    <p className="abs slab s k" style={{ left: '4cqw', top: '5cqw', fontSize: '6cqw', transform: 'rotate(-1.6deg)' }}>Live at the F1</p>
    <p className="abs slab s k b" style={{ left: '7cqw', top: '12.8cqw', fontSize: '5.6cqw', whiteSpace: 'nowrap', transform: 'rotate(1deg)' }}>Las Vegas Grand Prix</p>
    <img className="abs" src="/zine/art/trivia.webp" alt="" style={{ width: '92cqw', left: '4cqw', top: '22cqw', transform: 'rotate(-2deg)' }} loading="lazy" />
    <p className="abs s slab c" style={{ right: '4cqw', top: '83cqw', fontSize: '7cqw', transform: 'rotate(-3deg)' }}><span className="hand" style={{ fontWeight: '400', fontSize: '5.6cqw', textTransform: 'none' }}>your host</span><br />Daniel Ricciardo</p>
    <p className="abs hand" style={{ left: '6cqw', bottom: '12cqw', fontSize: '8.4cqw', transform: 'rotate(-2deg)' }}>played on iPads,<br />scored in Slack</p>
    <p className="abs sten" style={{ right: '4cqw', bottom: '9cqw', fontSize: '7cqw', lineHeight: '.95', textAlign: 'center', border: '1cqw solid', borderRadius: '50%', padding: '5cqw 2.6cqw 4.2cqw', transform: 'rotate(10deg)' }}>Used<br />live</p>
  </div></div>
  )
}

function Split() {
  return (
    <div className="f inv a2" style={{ '--r': '1.34' } as CSSProperties} aria-hidden="true"><i className="staple" style={{ left: '16%', top: '2%', transform: 'rotate(-7deg)' }} /><i className="staple" style={{ right: '13%', top: '2.3%', transform: 'rotate(9deg)' }} /><div className="sheet">
    <img className="abs" src="/zine/art/record.webp" alt="" style={{ width: '88cqw', left: '26cqw', top: '20cqw', transform: 'rotate(12deg)' }} loading="lazy" />
    <img className="abs" src="/zine/art/slackbot.webp" alt="" style={{ width: '88cqw', left: '3cqw', top: '7cqw', transform: 'rotate(-3deg)' }} loading="lazy" />
    <p className="abs hand" style={{ left: '11cqw', top: '30cqw', fontSize: '10cqw', transform: 'rotate(-7deg)' }}>meets</p>
    <img className="abs" src="/zine/art/codex.webp" alt="" style={{ width: '60cqw', left: '5cqw', top: '42cqw', transform: 'rotate(3deg)' }} loading="lazy" />
    <p className="abs sten s" style={{ left: '4cqw', top: '73cqw', fontSize: '6.7cqw', transform: 'rotate(-2deg)' }}>Split 7-inch, over MCP</p>
    <p className="abs cond" style={{ left: '5cqw', bottom: '12cqw', fontSize: '13.4cqw', lineHeight: '1.08' }}>No tunnel.<br />No open ports.</p>
  </div></div>
  )
}

const posters: Record<string, () => React.JSX.Element> = {
  'enterprise-grid-guest-reactivation': OneButton,
  'slackbot-tableau-next-pre-call-brief': SetList,
  'live-event-trivia-slack-app': Trivia,
  'slackbot-codex-plugin-mcp': Split,
}

export default function Poster({ slug }: { slug: string }) {
  const P = posters[slug]
  return P ? <P /> : null
}
