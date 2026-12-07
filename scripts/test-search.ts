// Tests /api/search against the built dist/search-index.json (run `npm run build` first).
import { readFileSync } from 'node:fs'
import handler from '../api/search.ts'

const indexText = readFileSync('dist/search-index.json', 'utf8')
const realFetch = globalThis.fetch
globalThis.fetch = (async (input: RequestInfo | URL) =>
  String(input).endsWith('/search-index.json') ? new Response(indexText, { status: 200 }) : realFetch(input)) as typeof fetch

let failed = 0
const check = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? `  (${extra})` : ''}`)
  if (!ok) failed++
}
type Body = { results: { external_ref: { id: string; type: string }; title: string; description: string; link: string; date_updated: string; content: string }[]; filters: unknown[]; error?: string }
const get = async (qs: string, ip = '1.1.1.1') => {
  const r = await handler.fetch(new Request(`http://localhost:3000/api/search${qs}`, { headers: { 'x-forwarded-for': ip } }))
  return { status: r.status, body: (await r.json()) as Body, headers: r.headers }
}
const post = async (b: unknown) => {
  const r = await handler.fetch(new Request('http://localhost:3000/api/search', { method: 'POST', body: JSON.stringify(b), headers: { 'x-forwarded-for': '2.2.2.2' } }))
  return { status: r.status, body: (await r.json()) as Body }
}

let r = await get('?q=codex+plugin')
check('codex plugin -> Codex project first', r.body.results[0]?.external_ref.id === 'project-slackbot-codex-plugin-mcp', r.body.results[0]?.title)
const first = r.body.results[0]
check('result has Slack fields', !!first && !!first.title && !!first.description && first.link.startsWith('https://') && /^\d{4}-\d{2}-\d{2}$/.test(first.date_updated) && !!first.content)
check('descriptions within 300 chars', r.body.results.every((x) => x.description.length <= 300))
check('CORS header', r.headers.get('access-control-allow-origin') === '*')

r = await get('?q=tableu') // typo
check('typo "tableu" finds Tableau project', r.body.results.some((x) => x.external_ref.id.includes('tableau')))
r = await get('?q=How%20does%20Michael%20keep%20AI%20answers%20grounded%3F')
check('natural-language question finds a grounding answer', r.body.results.slice(0, 3).some((x) => /ground/i.test(x.title + x.content)), r.body.results[0]?.title)
r = await get('?q=trivia')
check('trivia -> trivia project', r.body.results[0]?.external_ref.id === 'project-live-event-trivia-slack-app')
r = await get('?q=gluten+free+beer')
check('gluten free beer -> side project linking to the beer site', r.body.results[0]?.link === 'https://gf-beer.michaelbreeden.me')
r = await get('?q=dodgers')
check('dodgers returns something', r.body.results.length > 0)
r = await get('?q=mcp&type=faq')
check('type filter limits results', r.body.results.length > 0 && r.body.results.every((x) => x.external_ref.type === 'faq'))
r = await get('?q=zzqxv')
check('nonsense query returns nothing', r.body.results.length === 0)
r = await get('?q=&limit=100')
check('empty query browses, capped at 50', r.body.results.length === 50)
r = await get('?filters')
check('filters endpoint returns the type filter', JSON.stringify(r.body.filters).includes('multi_select'))
let p = await post({ query: 'salesforce case sync', filters: { type: ['project'] }, limit: 3 })
check('POST with filters works', p.status === 200 && p.body.results[0]?.external_ref.id === 'project-slack-salesforce-case-sync' && p.body.results.length <= 3)
p = await post('nope' as unknown)
check('POST bad body still 200 or 400', p.status === 200 || p.status === 400)
r = await get(`?q=${'a'.repeat(201)}`)
check('long query rejected', r.status === 400)
let last = 0
for (let i = 0; i < 125; i++) last = (await get('?q=slack', '9.9.9.9')).status
check('rate limit kicks in', last === 429)

// demo-hr checks
r = await get('?q=how%20much%20PTO%20do%20I%20get')
check('PTO question -> PTO policy first', r.body.results[0]?.external_ref.id === 'hr-paid-time-off-pto-policy', r.body.results[0]?.title)
check('PTO answer says 10 days', /10 days/.test(r.body.results[0]?.description ?? ''))
r = await get('?q=what%20are%20the%20company%20holidays')
check('holidays question -> holiday list first', r.body.results[0]?.external_ref.id === 'hr-company-holidays-2027', r.body.results[0]?.title)
r = await get('?q=parental%20leave')
check('parental leave found', r.body.results[0]?.external_ref.id === 'hr-parental-leave')
r = await get('?q=slackbot%20mcp&limit=5')
check('portfolio queries are not polluted by HR', r.body.results.every((x) => x.external_ref.type !== 'hr'))
check('HR links point to the hidden demo page', (await get('?q=pto&type=hr')).body.results.every((x) => x.link.startsWith('https://www.michaelbreeden.me/demo/hr/#')))
for (const f of ['dist/brief.md', 'dist/llms.txt', 'dist/sitemap.xml', 'dist/index.html']) {
  check(`demo HR not in ${f}`, !/Northwind|demo\/hr/.test(readFileSync(f, 'utf8')))
}
check('demo page is noindex', /noindex/.test(readFileSync('dist/demo/hr/index.html', 'utf8')))

r = await get('?q=HR-BEN-2027-OE')
check('policy code finds the open enrollment article', r.body.results[0]?.external_ref.id === 'hr-benefits-open-enrollment-2027')
check('open enrollment links to its anchor', r.body.results[0]?.link === 'https://www.michaelbreeden.me/demo/hr/#benefits-open-enrollment-2027')

const t0 = performance.now()
for (let i = 0; i < 50; i++) await get('?q=slackbot+mcp+salesforce', `3.3.3.${i}`)
check('fast: 50 searches', performance.now() - t0 < 1000, `${Math.round(performance.now() - t0)}ms`)

if (failed) {
  console.log(`${failed} failed`)
  process.exit(1)
}
console.log('all passed')
