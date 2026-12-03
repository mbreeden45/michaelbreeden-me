// Tests /api/mcp against the built dist/search-index.json (run `npm run build` first).
import { readFileSync } from 'node:fs'
import handler from '../api/mcp.ts'

const indexText = readFileSync('dist/search-index.json', 'utf8')
const realFetch = globalThis.fetch
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) =>
  String(input).endsWith('/search-index.json') ? new Response(indexText, { status: 200 }) : realFetch(input, init)) as typeof fetch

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
check('all tools are read-only', r.body.result.tools.every((t: { annotations: { readOnlyHint: boolean } }) => t.annotations.readOnlyHint))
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
