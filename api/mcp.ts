// A remote MCP server (Streamable HTTP, stateless, JSON responses) so Slackbot (or any MCP client) can search
// the site's knowledge base. Same index and ranking as /api/search; read-only tools only.
//
// Slack app setup: Features > MCP Servers > URL https://www.michaelbreeden.me/api/mcp, Auth Type "No auth"
// (all content is already public). If SLACK_SIGNING_SECRET is set, requests must carry a valid Slack signature.

import { createHmac, timingSafeEqual } from 'node:crypto'
import { MAX_QUERY, getIndex, rank, rateLimited, type Prepared, type SearchDoc } from './_lib/search-core.js'

const SERVER_INFO = { name: 'michaelbreeden-knowledge-base', title: 'Northwind KB (demo) + Michael Breeden portfolio', version: '1.0.0' }
const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
const PORTFOLIO_TYPES = ['project', 'side-project', 'experience', 'faq', 'ai', 'services', 'about']
const CONTENT_CHARS = 1500

const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }

const TOOLS = [
  // demo-hr: remove this tool with the demo HR content.
  {
    name: 'search_handbook',
    title: 'Search the Northwind employee handbook',
    description:
      'Search the Northwind Demo Co. employee handbook and HR policies: paid time off (PTO), company holidays, sick leave, parental leave, benefits and 401(k), remote and hybrid work, expenses, onboarding, and People Team contacts. Returns matching policies with their full text and a link to cite. Use for any question about company policy, time off, holidays or benefits.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'What to look for, e.g. "PTO days per year" or "2027 holidays".' } },
      required: ['query'],
    },
    annotations: { title: 'Search handbook', ...readOnly },
    types: ['hr'],
  },
  {
    name: 'search_portfolio',
    title: "Search Michael Breeden's portfolio",
    description:
      "Search Michael Breeden's public portfolio: Slackbot, MCP and Slack–Salesforce projects, side projects, work experience, certifications, AI practice and FAQ. Returns matching entries with text and a link to cite.",
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'What to look for, e.g. "Codex plugin" or "Tableau".' } },
      required: ['query'],
    },
    annotations: { title: 'Search portfolio', ...readOnly },
    types: PORTFOLIO_TYPES,
  },
  {
    name: 'get_document',
    title: 'Get a document by id',
    description: 'Get the full text of one document by the id returned from a search tool.',
    inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'Document id from a search result.' } }, required: ['id'] },
    annotations: { title: 'Get document', ...readOnly },
    types: null,
  },
] as const

type Rpc = { jsonrpc: '2.0'; id?: string | number | null; method?: string; params?: Record<string, unknown> }

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { ...(body === null ? {} : { 'Content-Type': 'application/json' }), 'Cache-Control': 'no-store', ...extra },
  })
const ok = (id: Rpc['id'], result: unknown) => ({ jsonrpc: '2.0', id: id ?? null, result })
const fail = (id: Rpc['id'], code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } })

function signatureValid(request: Request, raw: string): boolean {
  const secret = process.env.SLACK_SIGNING_SECRET
  if (!secret) return true
  const ts = request.headers.get('x-slack-request-timestamp') ?? ''
  const sig = request.headers.get('x-slack-signature') ?? ''
  if (!ts || !sig || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false
  const expected = `v0=${createHmac('sha256', secret).update(`v0:${ts}:${raw}`).digest('hex')}`
  return expected.length === sig.length && timingSafeEqual(Buffer.from(expected), Buffer.from(sig))
}

const formatDoc = (d: SearchDoc, full = false) =>
  [`## ${d.title}`, `id: ${d.id} · updated ${d.date_updated} · ${d.link}`, full ? d.content : d.content.slice(0, CONTENT_CHARS)].join('\n')

async function callTool(name: string, args: Record<string, unknown>, docs: Prepared[]) {
  const tool = TOOLS.find((t) => t.name === name)
  if (!tool) return null
  if (name === 'get_document') {
    const doc = docs.find((d) => d.doc.id === args.id)?.doc
    if (!doc) return { content: [{ type: 'text', text: `No document with id "${String(args.id)}".` }], isError: true }
    return { content: [{ type: 'text', text: formatDoc(doc, true) }], structuredContent: { document: doc } }
  }
  const query = typeof args.query === 'string' ? args.query.slice(0, MAX_QUERY) : ''
  if (!query.trim()) return { content: [{ type: 'text', text: 'Provide a query.' }], isError: true }
  const results = rank(docs, query, tool.types ? [...tool.types] : null, 5)
  if (results.length === 0) return { content: [{ type: 'text', text: `No results for "${query}".` }], structuredContent: { results: [] } }
  return {
    content: [{ type: 'text', text: `Top ${results.length} results for "${query}". Cite the link when answering.\n\n${results.map((r) => formatDoc(r.doc)).join('\n\n')}` }],
    structuredContent: {
      results: results.map(({ doc }) => ({ id: doc.id, title: doc.title, link: doc.link, description: doc.description, date_updated: doc.date_updated })),
    },
  }
}

async function handle(msg: Rpc, request: Request): Promise<object | null> {
  const { id, method, params = {} } = msg
  if (id === undefined) return null // notifications (e.g. notifications/initialized) get no response
  switch (method) {
    case 'initialize': {
      const asked = String(params.protocolVersion ?? '')
      return ok(id, {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions:
          'Read-only knowledge base. Use search_handbook for company policy, time off, holidays and benefits questions (fictional demo company Northwind Demo Co.). Use search_portfolio for questions about Michael Breeden. Always cite the link of the result you used.',
      })
    }
    case 'ping':
      return ok(id, {})
    case 'tools/list':
      return ok(id, { tools: TOOLS.map(({ types: _types, ...t }) => t) })
    case 'tools/call': {
      let docs: Prepared[]
      try {
        docs = await getIndex(request)
      } catch {
        return ok(id, { content: [{ type: 'text', text: 'The knowledge base is temporarily unavailable.' }], isError: true })
      }
      const result = await callTool(String(params.name ?? ''), (params.arguments ?? {}) as Record<string, unknown>, docs)
      return result ? ok(id, result) : fail(id, -32602, `Unknown tool: ${String(params.name)}`)
    }
    case 'resources/list':
      return ok(id, { resources: [] })
    case 'prompts/list':
      return ok(id, { prompts: [] })
    default:
      return fail(id, -32601, `Method not found: ${String(method)}`)
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    // Stateless server: no server-initiated stream (GET) and no sessions to delete.
    if (request.method === 'GET' || request.method === 'DELETE') return json({ error: 'method_not_allowed' }, 405, { Allow: 'POST' })
    if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, { Allow: 'POST' })
    if (rateLimited(request)) return json(fail(null, -32000, 'Rate limited'), 429)

    const raw = await request.text()
    if (raw.length > 100_000) return json(fail(null, -32600, 'Request too large'), 413)
    if (!signatureValid(request, raw)) return json(fail(null, -32001, 'Invalid signature'), 401)

    let body: unknown
    try {
      body = JSON.parse(raw)
    } catch {
      return json(fail(null, -32700, 'Parse error'), 400)
    }
    const batch = Array.isArray(body)
    const msgs = (batch ? body : [body]) as Rpc[]
    if (msgs.length === 0 || msgs.some((m) => !m || typeof m !== 'object' || m.jsonrpc !== '2.0'))
      return json(fail(null, -32600, 'Invalid request'), 400)

    const out = (await Promise.all(msgs.map((m) => handle(m, request)))).filter((r): r is object => r !== null)
    if (out.length === 0) return json(null, 202)
    return json(batch ? out : out[0])
  },
}
