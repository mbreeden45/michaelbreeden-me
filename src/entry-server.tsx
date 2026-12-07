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
// Same rules as renderBody() in public/demo/hr/page.js: "## "/"### " headings, "|" table rows, other lines bullets.
function renderHrBody(lines: string[]): string {
  const out: string[] = []
  let list: string[] = []
  let rows: string[][] = []
  const flush = () => {
    if (list.length) out.push(`<ul>${list.map((l) => `<li>${escHtml(l)}</li>`).join('')}</ul>`)
    if (rows.length) {
      const [head, ...body] = rows
      out.push(
        `<div class="tw"><table><thead><tr>${head.map((c) => `<th>${escHtml(c)}</th>`).join('')}</tr></thead><tbody>${body
          .map((r) => `<tr>${r.map((c) => `<td>${escHtml(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`,
      )
    }
    list = []
    rows = []
  }
  for (const raw of lines) {
    const line = raw.trim()
    if (!line || /^Policy ID:/i.test(line)) continue
    if (line.startsWith('|')) {
      if (list.length) flush()
      if (/^\|[\s:|-]+\|?$/.test(line)) continue
      rows.push(line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()))
      continue
    }
    const h = line.match(/^(#{2,3})\s+(.*)$/)
    if (h) {
      flush()
      out.push(h[1] === '##' ? `<h3>${escHtml(h[2])}</h3>` : `<h4>${escHtml(h[2])}</h4>`)
      continue
    }
    if (rows.length) flush()
    list.push(line.replace(/^[-*]\s+/, ''))
  }
  flush()
  return out.join('')
}

export function demoHrHtml() {
  const sections = demoHr
    .map(
      (h) =>
        `<section id="${h.slug}" data-doc="hr-${h.slug}"${h.policyId ? ` data-policy="${escHtml(h.policyId)}"` : ''}><h2>${escHtml(h.title)}</h2>${
          h.policyId ? `<p class="pid">Policy ID: <code>${escHtml(h.policyId)}</code></p>` : ''
        }<p class="desc"><strong>${escHtml(h.description)}</strong></p><div class="body">${renderHrBody(h.content)}</div><div class="live"></div></section>`,
    )
    .join('\n')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${DEMO_COMPANY} Employee Handbook (demo)</title><style>*,*::before,*::after{box-sizing:border-box}body{overflow-wrap:anywhere;font:16px/1.55 system-ui,sans-serif;max-width:46rem;margin:0 auto;padding:1.5rem 1rem 4rem;color:#1a1a1a;background:#fafaf7}h1{font-size:1.6rem}h2{margin-top:2.2rem;border-top:2px solid #1a1a1a;padding-top:1rem}section:target{background:#fff6d6;outline:8px solid #fff6d6}.note{font-size:.85rem;color:#666;border:1px dashed #999;padding:.5rem .75rem}.meta{font-size:.85rem;color:#555}.live h3{font-size:.95rem;margin:1.2rem 0 .4rem}.c{border-left:3px solid #c22;padding:.25rem .75rem;margin:.4rem 0;background:#fff}.c a{color:#1a1a1a;font-weight:600}.pend{font-size:.85rem;background:#eef;border:1px solid #99c;padding:.35rem .6rem;margin-top:.6rem}.c{position:relative}.del{position:absolute;top:.25rem;right:.4rem;border:0;background:none;color:#c22;cursor:pointer;font-size:.8rem;text-decoration:underline}form.cf{margin-top:.8rem;display:grid;gap:.4rem}form.cf input,form.cf textarea{font:inherit;padding:.45rem .55rem;border:1.5px solid #1a1a1a;background:#fff;border-radius:0}form.cf textarea{min-height:4.2rem;resize:vertical}form.cf .row{display:flex;gap:.5rem;align-items:center}form.cf input{flex:1;min-width:0}form.cf button,.btn{flex:none;font:inherit;font-weight:600;border:1.5px solid #1a1a1a;background:#1a1a1a;color:#fff;padding:.4rem .9rem;cursor:pointer}.btn.alt{background:#fff;color:#1a1a1a}.err{color:#c22;font-size:.85rem;min-height:1em}.sug{background:#fff;border:1px solid #99c;padding:.5rem .75rem;margin:.5rem 0;font-size:.9rem}.sug pre{white-space:pre-wrap;font:inherit;background:#f4f4fb;padding:.4rem .5rem;margin:.4rem 0}.admin{position:sticky;top:0;background:#1a1a1a;color:#fff;font-size:.85rem;padding:.4rem .75rem;display:flex;justify-content:space-between;align-items:center;z-index:5}.pid{font-size:.85rem;margin:-.4rem 0 .4rem}.pid code{background:#1a1a1a;color:#fff;padding:.1rem .4rem}.body h3{font-size:1.1rem;margin:1.4rem 0 .3rem}.body h4{font-size:1rem;margin:1rem 0 .2rem}.tw{overflow-x:auto;margin:.6rem 0}table{border-collapse:collapse;width:100%;font-size:.9rem;overflow-wrap:normal}th,td{border:1px solid #1a1a1a;padding:.4rem .5rem;text-align:left;vertical-align:top}th{background:#1a1a1a;color:#fff}td:first-child{font-weight:600}.admin button{background:none;border:0;color:#fff;text-decoration:underline;cursor:pointer;font:inherit}</style></head><body><h1>${DEMO_COMPANY} Employee Handbook</h1><p class="note">Demo content: a fictional company's HR policies, used to demonstrate Slack enterprise search. Not a real employer's policies.</p>\n${sections}\n<script src="/demo/hr/page.js" defer></script></body></html>\n`
}

export { getRoutes, llmsTxt, renderHead, sitemapXml }
