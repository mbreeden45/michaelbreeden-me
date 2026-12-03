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

interface SearchDoc {
  id: string
  type: string
  title: string
  description: string
  content: string
  link: string
  date_updated: string
  keywords: string[]
}

const TYPES = [
  { value: 'project', label: 'Customer projects' },
  { value: 'side-project', label: 'Side projects' },
  { value: 'experience', label: 'Experience' },
  { value: 'faq', label: 'FAQ' },
  { value: 'ai', label: 'AI practice' },
  { value: 'services', label: 'Services' },
  { value: 'about', label: 'About Michael' },
  { value: 'hr', label: 'HR (demo)' }, // demo-hr
]
const FILTERS = [
  {
    name: 'type',
    display_name: 'Type',
    display_name_plural: 'Types',
    type: 'multi_select',
    options: TYPES.map((t) => ({ name: t.label, value: t.value })),
  },
]

const MAX_LIMIT = 50
const MAX_QUERY = 200
const RATE_WINDOW_MS = 60_000
const RATE_MAX = 120
const INDEX_TTL_MS = 10 * 60_000
const CANONICAL_ORIGIN = 'https://www.michaelbreeden.me'

// ---------- index ----------

interface Prepared {
  doc: SearchDoc
  fields: { tokens: string[]; text: string; weight: number }[]
}
let index: { docs: Prepared[]; at: number } | undefined

function indexUrl(request: Request): string {
  if (process.env.SEARCH_INDEX_URL) return process.env.SEARCH_INDEX_URL
  const url = new URL(request.url)
  const own =
    url.host === 'www.michaelbreeden.me' ||
    url.host === 'michaelbreeden.me' ||
    url.host === process.env.VERCEL_URL ||
    url.host === process.env.VERCEL_BRANCH_URL ||
    /^localhost(:\d+)?$/.test(url.host)
  return `${own ? url.origin : CANONICAL_ORIGIN}/search-index.json`
}

async function getIndex(request: Request): Promise<Prepared[]> {
  if (index && Date.now() - index.at < INDEX_TTL_MS) return index.docs
  const res = await fetch(indexUrl(request), { signal: AbortSignal.timeout(5000) })
  const data: unknown = res.ok ? await res.json() : null
  if (!Array.isArray(data) || data.length === 0) throw new Error(`search index unavailable (${res.status})`)
  const docs = (data as SearchDoc[]).map((doc) => ({
    doc,
    fields: [
      { text: norm(doc.title), tokens: tokenize(doc.title), weight: 4 },
      { text: norm(doc.keywords.join(' ')), tokens: tokenize(doc.keywords.join(' ')), weight: 3 },
      { text: norm(doc.description), tokens: tokenize(doc.description), weight: 2 },
      { text: norm(doc.content), tokens: tokenize(doc.content), weight: 1 },
    ],
  }))
  index = { docs, at: Date.now() }
  return docs
}

// ---------- matching ----------

const STOP = new Set(
  'a an and are as at be by can do does for from has have how i in is it its me michael michaels my of on or the to was what when where which who why with you your about tell show find'.split(
    ' ',
  ),
)

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9+#.]+/g, ' ')
    .replace(/(^|\s)\.+|\.+(\s|$)/g, ' ')
    .trim()

const stem = (t: string) =>
  t.length > 4 ? t.replace(/(ies)$/, 'y').replace(/(ing|ed|es)$/, '').replace(/s$/, '') : t.length > 3 ? t.replace(/s$/, '') : t

const tokenize = (s: string) => norm(s).split(' ').filter(Boolean).map(stem)

function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  let j = 0
  let edits = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++
      j++
      continue
    }
    if (++edits > 1) return false
    if (a.length > b.length) i++
    else if (b.length > a.length) j++
    else {
      i++
      j++
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1
}

/** 1 for an exact token, 0.7 for a prefix, 0.5 for a one-letter typo, else 0. */
function termMatch(term: string, tokens: string[]): number {
  let best = 0
  for (const tok of tokens) {
    if (tok === term) return 1
    if (term.length >= 3 && tok.startsWith(term)) best = Math.max(best, 0.7)
    else if (term.length >= 5 && withinOneEdit(term, tok)) best = Math.max(best, 0.5)
  }
  return best
}

function rank(docs: Prepared[], query: string, types: string[] | null, limit: number) {
  const pool = types?.length ? docs.filter((d) => types.includes(d.doc.type)) : docs
  const phrase = norm(query)
  const terms = [...new Set(tokenize(query).filter((t) => !STOP.has(t)))]
  if (terms.length === 0) return pool.slice(0, limit).map((d) => ({ doc: d.doc, score: 0 }))

  const scored = []
  for (const d of pool) {
    let score = 0
    let matched = 0
    for (const term of terms) {
      let termScore = 0
      for (const f of d.fields) termScore += f.weight * termMatch(term, f.tokens)
      if (termScore > 0) matched++
      score += termScore
    }
    if (matched === 0) continue
    score *= matched / terms.length // reward results that match more of the query
    if (phrase.length > 3 && d.fields[0].text.includes(phrase)) score += 6
    else if (phrase.length > 3 && d.fields.some((f) => f.text.includes(phrase))) score += 2
    scored.push({ doc: d.doc, score: Math.round(score * 100) / 100 })
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit)
}

// ---------- http ----------

const hits = new Map<string, number[]>()
function rateLimited(request: Request): boolean {
  const fwd = request.headers.get('x-forwarded-for')
  const key = (fwd ? fwd.split(',')[0] : request.headers.get('x-real-ip') || 'unknown').trim()
  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS)
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(k)
  return recent.length > RATE_MAX
}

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

function parseTypes(v: unknown): string[] | null {
  const list = Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : []
  const valid = new Set(TYPES.map((t) => t.value))
  const out = list.map((x) => String(x).trim()).filter((x) => valid.has(x))
  return out.length ? out : null
}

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
