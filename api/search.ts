// Public search over the site's content, for a Slack enterprise search connector (or anything else).
// It reads /search-index.json, which the build generates from the same data files that render the pages,
// so it can only return what the site already publishes. No AI, no key: plain ranked keyword search with
// prefix and typo tolerance, because Slack rewrites queries before a connector sees them.
//
//   GET  /api/search?q=mcp+slackbot&type=project,faq&limit=10
//   POST /api/search  {"query": "mcp slackbot", "filters": {"type": ["project", "faq"]}, "limit": 10}
//   GET  /api/search?filters  -> just the filter definitions
//
// Each result carries Slack's result fields (external_ref, title, description, link, date_updated, content).

import { FILTERS, MAX_LIMIT, MAX_QUERY, getIndex, parseTypes, rank, rateLimited, type Prepared } from './_lib/search-core.js'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}
const json = (body: unknown, status = 200, cache = 'no-store') =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': cache, ...CORS },
  })

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
    if (request.method !== 'GET' && request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
    if (rateLimited(request)) return json({ error: 'rate_limited' }, 429)

    const url = new URL(request.url)
    let query = ''
    let types: string[] | null = null
    let limit = 10

    if (request.method === 'GET') {
      if (url.searchParams.has('filters')) return json({ filters: FILTERS }, 200, 'public, s-maxage=3600')
      query = url.searchParams.get('q') ?? url.searchParams.get('query') ?? ''
      types = parseTypes(url.searchParams.get('type'))
      limit = Number(url.searchParams.get('limit') || 10)
    } else {
      let body: Record<string, unknown>
      try {
        body = (await request.json()) as Record<string, unknown>
      } catch {
        return json({ error: 'invalid_json' }, 400)
      }
      query = typeof body.query === 'string' ? body.query : typeof body.q === 'string' ? body.q : ''
      const filters = (body.filters ?? {}) as Record<string, unknown>
      types = parseTypes(filters.type ?? body.type)
      limit = Number(body.limit || 10)
    }

    if (query.length > MAX_QUERY) return json({ error: 'query_too_long', max: MAX_QUERY }, 400)
    limit = Number.isFinite(limit) ? Math.min(MAX_LIMIT, Math.max(1, Math.floor(limit))) : 10

    let docs: Prepared[]
    try {
      docs = await getIndex(request)
    } catch {
      return json({ error: 'index_unavailable' }, 503)
    }

    const ranked = rank(docs, query, types, limit)
    return json(
      {
        query,
        filters_applied: types ? { type: types } : {},
        total: ranked.length,
        results: ranked.map(({ doc, score }) => ({
          external_ref: { id: doc.id, type: doc.type },
          title: doc.title,
          description: doc.description,
          link: doc.link,
          date_updated: doc.date_updated,
          content: doc.content,
          score,
        })),
        filters: FILTERS,
      },
      200,
      request.method === 'GET' ? 'public, s-maxage=300' : 'no-store',
    )
  },
}
