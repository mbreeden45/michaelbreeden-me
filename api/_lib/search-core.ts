// Shared search core for /api/search and /api/mcp (files under api/_lib are not deployed as functions).
import { byline, kbState, type KbState } from './kb-store.js'

// Reads /search-index.json, which the build generates from the same data files that render the pages.

export interface SearchDoc {
  id: string
  type: string
  title: string
  description: string
  content: string
  link: string
  date_updated: string
  keywords: string[]
}

export const TYPES = [
  { value: 'project', label: 'Customer projects' },
  { value: 'side-project', label: 'Side projects' },
  { value: 'experience', label: 'Experience' },
  { value: 'faq', label: 'FAQ' },
  { value: 'ai', label: 'AI practice' },
  { value: 'services', label: 'Services' },
  { value: 'about', label: 'About Michael' },
  { value: 'hr', label: 'HR (demo)' }, // demo-hr
]
export const FILTERS = [
  {
    name: 'type',
    display_name: 'Type',
    display_name_plural: 'Types',
    type: 'multi_select',
    options: TYPES.map((t) => ({ name: t.label, value: t.value })),
  },
]

export const MAX_LIMIT = 50
export const MAX_QUERY = 200
const RATE_WINDOW_MS = 60_000
const RATE_MAX = 120
const INDEX_TTL_MS = 10 * 60_000
const CANONICAL_ORIGIN = 'https://www.michaelbreeden.me'

// ---------- index ----------

export interface Prepared {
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

export async function getIndex(request: Request): Promise<Prepared[]> {
  if (index && Date.now() - index.at < INDEX_TTL_MS) return index.docs
  const res = await fetch(indexUrl(request), { signal: AbortSignal.timeout(5000) })
  const data: unknown = res.ok ? await res.json() : null
  if (!Array.isArray(data) || data.length === 0) throw new Error(`search index unavailable (${res.status})`)
  const docs = (data as SearchDoc[]).map(prepare)
  index = { docs, at: Date.now() }
  return docs
}

const clipText = (t: string, n: number) => (t.length <= n ? t : `${t.slice(0, n - 1).trimEnd()}…`)

function prepare(doc: SearchDoc): Prepared {
  return {
    doc,
    fields: [
      { text: norm(doc.title), tokens: tokenize(doc.title), weight: 4 },
      { text: norm(doc.keywords.join(' ')), tokens: tokenize(doc.keywords.join(' ')), weight: 3 },
      { text: norm(doc.description), tokens: tokenize(doc.description), weight: 2 },
      { text: norm(doc.content), tokens: tokenize(doc.content), weight: 1 },
    ],
  }
}

// demo-hr: the built index plus approved edits and comments from the database. If the database is
// unreachable, search still works on the built content.
export async function getDocs(request: Request): Promise<Prepared[]> {
  const docs = await getIndex(request)
  let state: KbState
  try {
    state = await kbState()
  } catch {
    return docs
  }
  if (state.overrides.length === 0 && state.comments.length === 0) return docs
  return docs.map((p) => {
    const o = state.overrides.find((x) => x.doc_id === p.doc.id)
    const comments = state.comments.filter((c) => c.doc_id === p.doc.id)
    if (!o && comments.length === 0) return p
    const content = [
      o ? o.content : p.doc.content,
      ...(o ? [`(Updated ${o.updated_at.slice(0, 10)} by ${byline(o.updated_by_name, o.updated_by_id)})`] : []),
      ...(comments.length ? ['Comments:', ...comments.map((c) => `- ${byline(c.author_name, c.author_id)}: ${c.body}`)] : []),
    ].join('\n')
    return prepare({
      ...p.doc,
      // An approved edit without a new summary gets one from its own text, so the two never disagree.
      description: o ? o.description || clipText(o.content.replace(/\n+/g, ' '), 300) : p.doc.description,
      content,
      date_updated: o ? o.updated_at.slice(0, 10) : p.doc.date_updated,
    })
  })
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

export function rank(docs: Prepared[], query: string, types: string[] | null, limit: number) {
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
export function rateLimited(request: Request): boolean {
  const fwd = request.headers.get('x-forwarded-for')
  const key = (fwd ? fwd.split(',')[0] : request.headers.get('x-real-ip') || 'unknown').trim()
  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS)
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(k)
  return recent.length > RATE_MAX
}

export function parseTypes(v: unknown): string[] | null {
  const list = Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : []
  const valid = new Set(TYPES.map((t) => t.value))
  const out = list.map((x) => String(x).trim()).filter((x) => valid.has(x))
  return out.length ? out : null
}
