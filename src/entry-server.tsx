import { renderToString } from 'react-dom/server'
import App from './App.tsx'
import { buildBrief } from './data/brief.ts'
import { buildSearchIndex } from './data/search.ts'
import { DEMO_COMPANY, demoHr } from './data/demo-hr.ts' // demo-hr
import { getRoutes, llmsTxt, renderHead, sitemapXml } from './seo.ts'

export function render(path: string) {
  return renderToString(<App path={path} />)
}

/** The agent's grounding document, published as /brief.md so anyone can read exactly what it answers from. */
export function briefMarkdown() {
  return `${buildBrief()}\n`
}

/** The public search index served by /api/search (for the Slack enterprise search connector). */
export function searchIndexJson(lastmod: string) {
  const docs = buildSearchIndex(lastmod)
  const ids = new Set(docs.map((d) => d.id))
  if (ids.size !== docs.length) throw new Error('search index: duplicate ids')
  return JSON.stringify(docs)
}

// demo-hr: an unlinked, noindex page that the demo HR search results link to.
const escHtml = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export function demoHrHtml() {
  const sections = demoHr
    .map(
      (h) =>
        `<section id="${h.slug}" data-doc="hr-${h.slug}"><h2>${escHtml(h.title)}</h2><p class="desc"><strong>${escHtml(h.description)}</strong></p><ul class="body">${h.content
          .map((c) => `<li>${escHtml(c)}</li>`)
          .join('')}</ul><div class="live"></div></section>`,
    )
    .join('\n')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${DEMO_COMPANY} Employee Handbook (demo)</title><style>body{font:16px/1.55 system-ui,sans-serif;max-width:46rem;margin:0 auto;padding:1.5rem 1rem 4rem;color:#1a1a1a;background:#fafaf7}h1{font-size:1.6rem}h2{margin-top:2.2rem;border-top:2px solid #1a1a1a;padding-top:1rem}section:target{background:#fff6d6;outline:8px solid #fff6d6}.note{font-size:.85rem;color:#666;border:1px dashed #999;padding:.5rem .75rem}.meta{font-size:.85rem;color:#555}.live h3{font-size:.95rem;margin:1.2rem 0 .4rem}.c{border-left:3px solid #c22;padding:.25rem .75rem;margin:.4rem 0;background:#fff}.c a{color:#1a1a1a;font-weight:600}.pend{font-size:.85rem;background:#eef;border:1px solid #99c;padding:.35rem .6rem;margin-top:.6rem}</style></head><body><h1>${DEMO_COMPANY} Employee Handbook</h1><p class="note">Demo content: a fictional company's HR policies, used to demonstrate Slack enterprise search. Not a real employer's policies.</p>\n${sections}\n<script>
(async () => {
  let s
  try { s = await (await fetch('/api/kb', { cache: 'no-store' })).json() } catch { return }
  if (!s || !s.configured) return
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }
  const person = (p) => {
    if (p && p.profile && /^https:\\/\\/app\\.slack\\.com\\/team\\/[A-Z0-9]+$/.test(p.profile)) {
      const a = el('a', '', p.name); a.href = p.profile; a.target = '_blank'; a.rel = 'noopener'; return a
    }
    return el('strong', '', (p && p.name) || 'Someone in Slack')
  }
  const day = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  for (const sec of document.querySelectorAll('section[data-doc]')) {
    const id = sec.dataset.doc, live = sec.querySelector('.live')
    const o = s.overrides.find((x) => x.doc_id === id)
    if (o) {
      const sum = o.description || o.content.replace(/\\n+/g, ' ')
      sec.querySelector('.desc strong').textContent = sum.length > 300 ? sum.slice(0, 299) + '…' : sum
      const ul = sec.querySelector('ul.body'); ul.textContent = ''
      for (const line of o.content.split('\\n').filter(Boolean)) ul.append(el('li', '', line))
      const m = el('p', 'meta'); m.append('Updated ' + day(o.updated_at) + ' · approved by ', person(o.updated_by)); live.append(m)
    }
    const pend = s.suggestions.filter((x) => x.doc_id === id && x.status === 'pending')
    if (pend.length) {
      const p = el('p', 'pend', pend.length + ' suggested edit' + (pend.length > 1 ? 's' : '') + ' awaiting review: ')
      pend.forEach((x, i) => { if (i) p.append(', '); p.append('#' + x.id + ' by ', person(x.author)) })
      live.append(p)
    }
    const cs = s.comments.filter((x) => x.doc_id === id)
    if (cs.length) {
      live.append(el('h3', '', 'Comments (' + cs.length + ')'))
      for (const c of cs) {
        const d = el('div', 'c'); const h = el('div', 'meta'); h.append(person(c.author), ' · ' + day(c.created_at))
        d.append(h, el('div', '', c.body)); live.append(d)
      }
    }
  }
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView()
})()
</script></body></html>\n`
}

export { getRoutes, llmsTxt, renderHead, sitemapXml }
