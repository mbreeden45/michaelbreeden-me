import { renderToString } from 'react-dom/server'
import App from './App.tsx'
import { buildBrief } from './data/brief.ts'
import { buildSearchIndex } from './data/search.ts'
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

export { getRoutes, llmsTxt, renderHead, sitemapXml }
