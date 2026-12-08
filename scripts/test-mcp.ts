// Tests /api/mcp against the built dist/search-index.json (run `npm run build` first).
import { readFileSync } from 'node:fs'
import handler from '../api/mcp.ts'

const indexText = readFileSync('dist/search-index.json', 'utf8')
const realFetch = globalThis.fetch

// In-memory stand-in for the kb_* Supabase functions (demo-hr).
process.env.KB_SUPABASE_URL = 'https://kb.test'
process.env.KB_SUPABASE_KEY = 'anon'
process.env.KB_SECRET = 's3cret'
process.env.SLACK_BOT_TOKEN = 'xoxb-test'
const db = { comments: [] as any[], suggestions: [] as any[], overrides: [] as any[] } // eslint-disable-line @typescript-eslint/no-explicit-any
let seq = 0
const now = () => new Date().toISOString()
function fakeRpc(fn: string, a: Record<string, any>): [number, unknown] { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (fn !== 'kb_state' && a.p_secret !== 's3cret') return [400, { message: 'not allowed' }]
  if (fn === 'kb_state') return [200, db]
  if (fn === 'kb_add_comment') {
    const c = { id: ++seq, doc_id: a.p_doc_id, body: a.p_body, author_id: a.p_author_id, author_team: a.p_author_team, author_name: a.p_author_name, created_at: now() }
    db.comments.push(c)
    return [200, c]
  }
  if (fn === 'kb_suggest_edit') {
    const x = { id: ++seq, doc_id: a.p_doc_id, proposed_content: a.p_content, proposed_description: a.p_description, reason: a.p_reason, status: 'pending', author_id: a.p_author_id, author_team: a.p_author_team, author_name: a.p_author_name, created_at: now() }
    db.suggestions.unshift(x)
    return [200, x]
  }
  if (fn === 'kb_review') {
    const x = db.suggestions.find((y) => y.id === a.p_id && y.status === 'pending')
    if (!x) return [400, { message: `no pending suggestion with id ${a.p_id}` }]
    Object.assign(x, { status: a.p_decision, reviewed_by_id: a.p_reviewer_id, reviewed_by_name: a.p_reviewer_name, review_note: a.p_note, reviewed_at: now() })
    if (a.p_decision === 'approved') {
      db.overrides = db.overrides.filter((o) => o.doc_id !== x.doc_id)
      db.overrides.push({ doc_id: x.doc_id, content: x.proposed_content, description: x.proposed_description, suggestion_id: x.id, updated_by_id: a.p_reviewer_id, updated_by_name: a.p_reviewer_name, updated_at: now() })
    }
    return [200, x]
  }
  if (fn === 'kb_delete_comment') {
    const i = db.comments.findIndex((c) => c.id === a.p_id)
    if (i < 0) return [400, { message: `no comment with id ${a.p_id}` }]
    return [200, db.comments.splice(i, 1)[0]]
  }
  return [404, { message: 'no such function' }]
}
const usersInfoCalls: string[] = []
const helpCalls: Record<string, string>[] = []
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input)
  if (url.endsWith('/search-index.json')) return new Response(indexText, { status: 200 })
  if (url.startsWith('https://kb.test/rest/v1/rpc/')) {
    const [status, body] = fakeRpc(url.split('/').pop()!, JSON.parse(String(init?.body ?? '{}')))
    return new Response(JSON.stringify(body), { status })
  }
  if (url.startsWith('https://hooks.test/')) {
    helpCalls.push(JSON.parse(String(init?.body)))
    return new Response(JSON.stringify({ ok: true }))
  }
  if (url.startsWith('https://slack.com/api/users.info')) {
    usersInfoCalls.push(url)
    return new Response(JSON.stringify({ ok: true, user: { profile: { display_name: 'Michael B', real_name: 'Michael Breeden' } } }))
  }
  return realFetch(input, init)
}) as typeof fetch

let failed = 0
const check = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? `  (${extra})` : ''}`)
  if (!ok) failed++
}
let n = 0
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rpc = async (method: string, params?: unknown, notify = false): Promise<{ status: number; body: any }> => {
  const r = await handler.fetch(
    new Request('http://localhost:3000/api/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'x-forwarded-for': '7.7.7.7' },
      body: JSON.stringify({ jsonrpc: '2.0', ...(notify ? {} : { id: ++n }), method, params }),
    }),
  )
  return { status: r.status, body: r.status === 202 ? null : await r.json() }
}

let r = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } })
check('initialize echoes a supported protocol version', r.body.result?.protocolVersion === '2025-06-18')
check('initialize advertises tools', !!r.body.result?.capabilities?.tools)
r = await rpc('notifications/initialized', undefined, true)
check('notification -> 202 with no body', r.status === 202)
r = await rpc('tools/list')
const names = r.body.result.tools.map((t: { name: string }) => t.name)
check('tools/list has the three tools', ['search_handbook', 'search_portfolio', 'get_document'].every((x) => names.includes(x)), names.join(','))
check('search and read tools are read-only', r.body.result.tools.filter((t: { name: string }) => ['search_handbook', 'search_portfolio', 'get_document', 'list_suggestions'].includes(t.name)).every((t: { annotations: { readOnlyHint: boolean } }) => t.annotations.readOnlyHint))
check('no internal fields leak', r.body.result.tools.every((t: object) => !('types' in t)))
r = await rpc('tools/call', { name: 'search_handbook', arguments: { query: 'how many PTO days do I get' } })
check('handbook: PTO question answered with 10 days', /Paid Time Off/.test(r.body.result.content[0].text) && /10 days/.test(r.body.result.content[0].text))
check('handbook: only HR results', r.body.result.structuredContent.results.every((x: { id: string }) => x.id.startsWith('hr-')))
r = await rpc('tools/call', { name: 'search_handbook', arguments: { query: 'thanksgiving week off' } })
check('handbook: thanksgiving finds holidays', /Company Holidays 2027/.test(r.body.result.content[0].text))
r = await rpc('tools/call', { name: 'search_portfolio', arguments: { query: 'codex plugin' } })
check('portfolio: codex first, no HR', r.body.result.structuredContent.results[0].id === 'project-slackbot-codex-plugin-mcp' && r.body.result.structuredContent.results.every((x: { id: string }) => !x.id.startsWith('hr-')))
r = await rpc('tools/call', { name: 'get_document', arguments: { id: 'hr-parental-leave' } })
check('get_document returns full text', /12 weeks/.test(r.body.result.content[0].text))
r = await rpc('tools/call', { name: 'get_document', arguments: { id: 'nope' } })
check('get_document unknown id -> isError', r.body.result.isError === true)
r = await rpc('tools/call', { name: 'delete_everything', arguments: {} })
check('unknown tool -> JSON-RPC error', r.body.error?.code === -32602)
r = await rpc('bogus/method')
check('unknown method -> -32601', r.body.error?.code === -32601)
r = await rpc('ping')
check('ping', JSON.stringify(r.body.result) === '{}')
// ---- open enrollment article (demo-hr) ----
for (const [q, why] of [
  ['I missed the open enrollment deadline and forgot to add my dependent', 'missed deadline'],
  ['HR-BEN-2027-OE', 'policy code'],
  ['does my FSA roll over', 'FSA rollover'],
  ['open enrollment deadline', 'deadline'],
]) {
  r = await rpc('tools/call', { name: 'search_handbook', arguments: { query: q } })
  check(`open enrollment article first for "${why}"`, r.body.result.structuredContent.results[0]?.id === 'hr-benefits-open-enrollment-2027', r.body.result.structuredContent.results[0]?.id)
}
r = await rpc('tools/call', { name: 'search_handbook', arguments: { query: 'missed open enrollment deadline exception' } })
const oe = r.body.result.content[0].text
check('snippet carries policy id, HR case, 5 business days and the table', /HR-BEN-2027-OE/.test(oe) && /HR case within 5 business days/.test(oe) && /\| FSA Rollover \| No \|/.test(oe))
check('snippet says bots cannot grant exceptions', /bots cannot grant post-deadline exceptions/i.test(oe))

// ---- human help (demo-hr) ----
r = await rpc('tools/call', { name: 'search_handbook', arguments: { query: 'pto' } })
check('handbook answers offer a person', /open an HR case with request_human_help/.test(r.body.result.content[0].text))
r = await rpc('tools/call', { name: 'search_portfolio', arguments: { query: 'codex' } })
check('portfolio answers do not', !/Need a person\?/.test(r.body.result.content[0].text))
r = await rpc('tools/call', { name: 'request_human_help', arguments: { summary: 'x', share_details: 'yes' } })
check('without HELP_WORKFLOW_URL -> friendly error', r.body.result.isError === true && /try again/.test(r.body.result.content[0].text))
process.env.HELP_WORKFLOW_URL = 'https://hooks.test/triggers/1'
r = await rpc('tools/call', { name: 'request_human_help', arguments: { summary: 'Missed the Dec 7 deadline and forgot to add a newborn.', doc_id: 'hr-benefits-open-enrollment-2027', share_details: 'yes' }, _meta: { slack: { user_id: 'U0TESTUSER' } } })
let hc = helpCalls.at(-1)!
check('yes: workflow gets all six fields', hc.requester === 'U0TESTUSER' && /newborn/.test(hc.summary) && hc.policy_id === 'HR-BEN-2027-OE' && hc.share_details === 'yes' && /benefits-open-enrollment-2027$/.test(hc.article_link) && /Open Enrollment/.test(hc.article_title))
r = await rpc('tools/call', { name: 'request_human_help', arguments: { summary: 'Private medical detail', doc_id: 'hr-parental-leave', share_details: 'no' }, _meta: { slack: { user_id: 'U0TESTUSER' } } })
hc = helpCalls.at(-1)!
check('no: summary withheld, asks for a DM', hc.share_details === 'no' && !/medical/.test(hc.summary) && /DM them/.test(hc.summary) && hc.policy_id === 'no policy ID')
r = await rpc('tools/call', { name: 'request_human_help', arguments: { summary: 'q', share_details: 'Yea do it' } })
hc = helpCalls.at(-1)!
check('loose yes normalised to "yes", no requester without Slack id', hc.share_details === 'yes' && !('requester' in hc))
delete process.env.HELP_WORKFLOW_URL

// ---- comments and suggested edits (demo-hr) ----
const slackMeta = { _meta: { slack: { user_id: 'U0TESTUSER', team_id: 'T0TESTTEAM', enterprise_id: 'E0TEST' } } }
r = await rpc('tools/list')
const tl = r.body.result.tools
check('write tools are listed and not read-only', ['add_comment', 'suggest_edit', 'review_suggestion'].every((n) => tl.find((t: { name: string; annotations: { readOnlyHint: boolean } }) => t.name === n)?.annotations.readOnlyHint === false))
r = await rpc('tools/call', { name: 'add_comment', arguments: { doc_id: 'hr-paid-time-off-pto-policy', comment: 'Does PTO accrue during parental leave?' }, ...slackMeta })
check('add_comment uses the Slack display name and profile link', /Michael B \(https:\/\/app\.slack\.com\/team\/U0TESTUSER\)/.test(r.body.result.content[0].text), r.body.result.content[0].text.slice(0, 90))
check('users.info was called for the Slack user', usersInfoCalls.some((u) => u.includes('U0TESTUSER')))
r = await rpc('tools/call', { name: 'add_comment', arguments: { doc_id: 'hr-company-holidays-2027', comment: 'Is Veterans Day off?', author_name: 'Pat Example' } })
check('without Slack identity, author_name is used', /Pat Example/.test(r.body.result.content[0].text) && db.comments[1].author_id === null)
r = await rpc('tools/call', { name: 'add_comment', arguments: { doc_id: 'project-slackbot-codex-plugin-mcp', comment: 'spam' } })
check('comments refused on portfolio content', r.body.result.isError === true && db.comments.length === 2)
r = await rpc('tools/call', { name: 'search_handbook', arguments: { query: 'parental leave accrue PTO' } })
check('comments are searchable', /Does PTO accrue during parental leave/.test(r.body.result.content[0].text))
r = await rpc('tools/call', { name: 'suggest_edit', arguments: { doc_id: 'hr-paid-time-off-pto-policy', new_content: 'Full-time employees receive 15 days of PTO per year.\nUp to 5 days roll over.', new_summary: 'Full-time employees get 15 days of PTO per year.', reason: 'Policy changed for 2027' }, ...slackMeta })
check('suggest_edit creates pending #', /Suggested edit #\d+ .* waiting for review/.test(r.body.result.content[0].text))
const sid = r.body.result.structuredContent.suggestion.id
r = await rpc('tools/call', { name: 'search_handbook', arguments: { query: 'how many PTO days' } })
check('pending edit does not change the article', /10 days/.test(r.body.result.content[0].text) && !/15 days of PTO/.test(r.body.result.content[0].text))
r = await rpc('tools/call', { name: 'get_document', arguments: { id: 'hr-paid-time-off-pto-policy' } })
check('get_document lists pending edits', new RegExp(`Pending suggested edits: #${sid}`).test(r.body.result.content[0].text))
r = await rpc('tools/call', { name: 'list_suggestions', arguments: {} })
check('list_suggestions shows it', new RegExp(`#${sid} \\[pending\\]`).test(r.body.result.content[0].text))
process.env.KB_APPROVERS = 'U0SOMEONEELSE'
r = await rpc('tools/call', { name: 'review_suggestion', arguments: { suggestion_id: sid, decision: 'approve' }, ...slackMeta })
check('non-approver cannot approve when KB_APPROVERS is set', r.body.result.isError === true)
process.env.KB_APPROVERS = 'U0TESTUSER'
r = await rpc('tools/call', { name: 'review_suggestion', arguments: { suggestion_id: sid, decision: 'approve', note: 'Thanks!' }, ...slackMeta })
check('approver approves', /Approved #/.test(r.body.result.content[0].text))
delete process.env.KB_APPROVERS
r = await rpc('tools/call', { name: 'search_handbook', arguments: { query: 'how many PTO days' } })
check('approved edit is live in search', /15 days of PTO/.test(r.body.result.content[0].text) && /approved|Updated/.test(r.body.result.content[0].text))
r = await rpc('tools/call', { name: 'review_suggestion', arguments: { suggestion_id: sid, decision: 'approve' }, ...slackMeta })
check('cannot approve twice', r.body.result.isError === true && /no pending suggestion/.test(r.body.result.content[0].text))
r = await rpc('tools/call', { name: 'suggest_edit', arguments: { doc_id: 'hr-sick-leave-policy', new_content: 'All employees receive 7 paid sick days per year.', reason: 'test' }, ...slackMeta })
await rpc('tools/call', { name: 'review_suggestion', arguments: { suggestion_id: r.body.result.structuredContent.suggestion.id, decision: 'approve' }, ...slackMeta })
const searchHandler = (await import('../api/search.ts')).default
const sh = (await (await searchHandler.fetch(new Request('http://localhost:3000/api/search?q=sick+days&type=hr', { headers: { 'x-forwarded-for': '8.8.8.8' } }))).json()) as { results: { description: string }[] }
check('edit without new_summary: summary follows the new text', /7 paid sick days/.test(sh.results[0]?.description ?? ''), sh.results[0]?.description.slice(0, 60))
const saved = process.env.KB_SECRET
process.env.KB_SECRET = 'wrong'
r = await rpc('tools/call', { name: 'add_comment', arguments: { doc_id: 'hr-parental-leave', comment: 'x' } })
check('wrong server secret -> friendly error, no write', r.body.result.isError === true && db.comments.length === 2)
process.env.KB_SECRET = saved
const kbHandler = (await import('../api/kb.ts')).default
const kb = (await (await kbHandler.fetch(new Request('http://localhost:3000/api/kb'))).json()) as { comments: { author: { name: string; profile: string | null } }[] }
check('/api/kb shows authors with profile links', kb.comments[0].author.profile === 'https://app.slack.com/team/U0TESTUSER' && kb.comments[1].author.profile === null)

// ---- web page backend (/api/kb POST) ----
process.env.KB_ADMIN_KEY = 'admin-key-for-tests-123456'
const kbPost = async (body: unknown, headers: Record<string, string> = {}) => {
  const res = await kbHandler.fetch(
    new Request('http://localhost:3000/api/kb', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://localhost:3000', 'x-forwarded-for': '6.6.6.6', ...headers },
      body: JSON.stringify(body),
    }),
  )
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}
const admin = { 'x-kb-admin': 'admin-key-for-tests-123456' }
let k = await kbPost({ action: 'comment', doc_id: 'hr-parental-leave', body: 'Web comment', name: 'Jordan' })
check('anyone can comment from the page', k.status === 200 && db.comments.some((c) => c.body === 'Web comment' && c.author_name === 'Jordan' && c.author_team === 'TWEB'))
const webId = db.comments.find((c) => c.body === 'Web comment').id
k = await kbPost({ action: 'comment', doc_id: 'project-slackbot-codex-plugin-mcp', body: 'nope' })
check('page comments refused on portfolio ids', k.status === 400)
k = await (async () => {
  const res = await kbHandler.fetch(new Request('http://localhost:3000/api/kb', { method: 'POST', headers: { origin: 'https://evil.example', 'content-type': 'application/json' }, body: JSON.stringify({ action: 'comment', doc_id: 'hr-parental-leave', body: 'x' }) }))
  return { status: res.status, body: {} }
})()
check('cross-site posts refused', k.status === 403)
k = await kbPost({ action: 'delete_comment', id: webId })
check('delete without admin key refused', k.status === 401 && db.comments.some((c) => c.id === webId))
k = await kbPost({ action: 'delete_comment', id: webId }, { 'x-kb-admin': 'admin-key-for-tests-12345X' })
check('delete with wrong admin key refused', k.status === 401)
k = await kbPost({ action: 'whoami' }, admin)
check('whoami recognises the admin key', k.body.admin === true)
k = await kbPost({ action: 'delete_comment', id: webId }, admin)
check('admin deletes a comment', k.status === 200 && !db.comments.some((c) => c.id === webId))
k = await kbPost({ action: 'delete_comment', id: webId }, admin)
check('deleting twice -> friendly error', k.status === 400 && /no comment/.test(String(k.body.error)))
const sug2 = fakeRpc('kb_suggest_edit', { p_secret: 's3cret', p_doc_id: 'hr-benefits-overview', p_content: 'New benefits text', p_description: null, p_reason: 'r', p_author_id: null, p_author_team: null, p_author_name: 'X' })[1] as { id: number }
k = await kbPost({ action: 'review', id: sug2.id, decision: 'approve' })
check('review without admin key refused', k.status === 401)
k = await kbPost({ action: 'review', id: sug2.id, decision: 'reject' }, admin)
check('admin rejects a suggestion', k.status === 200 && db.suggestions.find((x) => x.id === sug2.id).status === 'rejected')
let limited = 0
for (let i = 0; i < 12; i++) if ((await kbPost({ action: 'comment', doc_id: 'hr-parental-leave', body: 'flood ' + i }, { 'x-forwarded-for': '5.5.5.5' })).status === 429) limited++
check('web comments are rate limited', limited >= 1)

const g = await handler.fetch(new Request('http://localhost:3000/api/mcp'))
check('GET -> 405', g.status === 405)
process.env.SLACK_SIGNING_SECRET = 'test-secret'
r = await rpc('ping')
check('with signing secret set, unsigned request rejected', r.status === 401)
delete process.env.SLACK_SIGNING_SECRET

if (failed) {
  console.log(`${failed} failed`)
  process.exit(1)
}
console.log('all passed')
