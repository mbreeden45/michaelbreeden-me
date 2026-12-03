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
        `<section id="${h.slug}"><h2>${escHtml(h.title)}</h2><p><strong>${escHtml(h.description)}</strong></p><ul>${h.content
          .map((c) => `<li>${escHtml(c)}</li>`)
          .join('')}</ul></section>`,
    )
    .join('\n')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${DEMO_COMPANY} Employee Handbook (demo)</title><style>body{font:16px/1.55 system-ui,sans-serif;max-width:46rem;margin:0 auto;padding:1.5rem 1rem 4rem;color:#1a1a1a;background:#fafaf7}h1{font-size:1.6rem}h2{margin-top:2.2rem;border-top:2px solid #1a1a1a;padding-top:1rem}section:target{background:#fff6d6;outline:8px solid #fff6d6}.note{font-size:.85rem;color:#666;border:1px dashed #999;padding:.5rem .75rem}</style></head><body><h1>${DEMO_COMPANY} Employee Handbook</h1><p class="note">Demo content: a fictional company's HR policies, used to demonstrate Slack enterprise search. Not a real employer's policies.</p>\n${sections}\n</body></html>\n`
}

export { getRoutes, llmsTxt, renderHead, sitemapXml }
