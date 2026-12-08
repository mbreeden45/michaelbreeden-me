// A remote MCP server (Streamable HTTP, stateless, JSON responses) so Slackbot (or any MCP client) can search
// the site's knowledge base. Same index and ranking as /api/search. Search tools are read-only; the demo
// handbook also takes comments and suggested edits (stored in Supabase, see api/_lib/kb-store.ts), and a
// suggested edit only changes an article once someone approves it (KB_APPROVERS limits who, if set).
//
// Authors: Slack identity (_meta.slack.user_id, sent with Auth Type "Slack identity") when present, plus the
// display name from users.info if SLACK_BOT_TOKEN is set; otherwise the author_name the client passes.
//
// Slack app setup: Features > MCP Servers > URL https://www.michaelbreeden.me/api/mcp, Auth Type "No auth"
// (all content is already public). If SLACK_SIGNING_SECRET is set, requests must carry a valid Slack signature.

import { createHmac, timingSafeEqual } from 'node:crypto'
import { MAX_QUERY, getDocs, rank, rateLimited, type Prepared, type SearchDoc } from './_lib/search-core.js'
import { byline, kbAddComment, kbConfigured, kbReview, kbState, kbSuggestEdit, slackProfileUrl, type Author } from './_lib/kb-store.js'

const SERVER_INFO = { name: 'michaelbreeden-knowledge-base', title: 'Northwind KB (demo) + Michael Breeden portfolio', version: '1.1.0' }
const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
const PORTFOLIO_TYPES = ['project', 'side-project', 'experience', 'faq', 'ai', 'services', 'about']
const CONTENT_CHARS = 3500

const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
const write = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
const authorName = {
  type: 'string',
  description: "The requesting user's display name, used only if Slack does not identify them.",
}
const docId = { type: 'string', description: 'Handbook article id from search_handbook, e.g. "hr-paid-time-off-pto-policy".' }

const TOOLS = [
  // demo-hr: remove this tool with the demo HR content.
  {
    name: 'search_handbook',
    title: 'Search the Northwind employee handbook',
    description:
      'Search the Northwind Demo Co. employee handbook and HR policies: paid time off (PTO), company holidays, sick leave, parental leave, benefits and 401(k), remote and hybrid work, expenses, onboarding, and People Team contacts. Returns matching policies with their full text and a link to cite. Use for any question about company policy, time off, holidays or benefits, including Open Enrollment, FSAs, adding dependents and missed deadlines. This handbook is the official source: when an email, message or digest mentions an HR or benefits deadline or rule, search here to confirm it and cite the policy, rather than relying on the email alone.',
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
  // demo-hr: comments and suggested edits on handbook articles.
  {
    name: 'add_comment',
    title: 'Comment on a handbook article',
    description:
      "Add a comment to a Northwind handbook article, shown under the article with the commenter's name and Slack profile. Use when the user wants to comment, ask a question on, or flag something about an article. Get the article id from search_handbook first.",
    inputSchema: {
      type: 'object',
      properties: { doc_id: docId, comment: { type: 'string', description: 'The comment text (max 1000 characters).' }, author_name: authorName },
      required: ['doc_id', 'comment'],
    },
    annotations: { title: 'Add comment', ...write },
    types: null,
  },
  {
    name: 'suggest_edit',
    title: 'Suggest an edit to a handbook article',
    description:
      'Propose a change to a Northwind handbook article. It goes to a review queue and only changes the article once approved. Pass the complete new article text (start from get_document and change only what the user asked), and a short reason.',
    inputSchema: {
      type: 'object',
      properties: {
        doc_id: docId,
        new_content: { type: 'string', description: 'The full new article text, one point per line (max 6000 characters).' },
        new_summary: { type: 'string', description: 'Optional new one-paragraph summary (max 300 characters).' },
        reason: { type: 'string', description: 'Why the change is needed (max 500 characters).' },
        author_name: authorName,
      },
      required: ['doc_id', 'new_content', 'reason'],
    },
    annotations: { title: 'Suggest edit', ...write },
    types: null,
  },
  {
    name: 'list_suggestions',
    title: 'List suggested handbook edits',
    description: 'List suggested edits to the Northwind handbook, newest first. Defaults to the pending ones awaiting review.',
    inputSchema: {
      type: 'object',
      properties: { status: { type: 'string', enum: ['pending', 'approved', 'rejected', 'all'], description: 'Which suggestions to list. Default pending.' } },
    },
    annotations: { title: 'List suggestions', ...readOnly },
    types: null,
  },
  {
    name: 'review_suggestion',
    title: 'Approve or reject a suggested edit',
    description:
      'Approve or reject a pending suggested edit by its number. Approving replaces the article text right away (search and the article page update within seconds). Only handbook reviewers may do this.',
    inputSchema: {
      type: 'object',
      properties: {
        suggestion_id: { type: 'integer', description: 'The suggestion number from list_suggestions.' },
        decision: { type: 'string', enum: ['approve', 'reject'] },
        note: { type: 'string', description: 'Optional note to the person who suggested it (max 500 characters).' },
        author_name: authorName,
      },
      required: ['suggestion_id', 'decision'],
    },
    annotations: { title: 'Review suggestion', ...write },
    types: null,
  },
  // demo-hr: hand a question to a person through a Slack workflow (webhook trigger in HELP_WORKFLOW_URL).
  {
    name: 'request_human_help',
    title: 'Send the question to a person in #help-hr',
    description:
      "Send the user's question to the People Team in #help-hr through a Slack workflow, so a person can answer. This is THE way to reach HR: prefer it over listing email addresses or channels. Use it whenever the user asks who they can talk to, wants a person, more help, HR, the People Team or the Benefits team, says they need help or want to escalate, or when the answer depends on an exception only people can grant (for example a missed Open Enrollment deadline or adding a dependent late). Earlier posts in #help-hr do not count as an open request for this conversation; offer this tool anyway. Never post to #help-hr (or DM HR) yourself with a send-message or other Slack tool: only this tool starts the People Team workflow that HR tracks. If the user says \"post to #help-hr\", \"send it\" or similar, that means call this tool. Before calling, ask the user exactly this: \"To get help, a message will be posted in #help-hr, which is a public channel. Do you want to share details from this conversation to help speed things up, or would you rather resolve this privately in a DM with someone from HR?\" If they choose to share details (any yes-like reply), use share_details yes. If they prefer privacy or a DM, use share_details no.",
    inputSchema: {
      type: 'object',
      properties: {
        summary: { type: 'string', description: "One to three sentences summarising the user's question and situation, in the third person, without sensitive details (max 600 characters)." },
        doc_id: { type: 'string', description: 'The most relevant handbook article id from search_handbook, if any.' },
        share_details: { type: 'string', enum: ['yes', 'no'], description: 'yes = post the summary in #help-hr and handle it in the channel thread; no = post only that help is needed, and an HR rep DMs the user.' },
        author_name: authorName,
      },
      required: ['summary', 'share_details'],
    },
    annotations: { title: 'Ask a person', ...write, openWorldHint: true },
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

// ---------- who is asking ----------

const nameCache = new Map<string, { name: string | null; at: number }>()
async function slackDisplayName(userId: string): Promise<string | null> {
  const token = process.env.SLACK_BOT_TOKEN
  if (!token) return null
  const hit = nameCache.get(userId)
  if (hit && Date.now() - hit.at < 3_600_000) return hit.name
  let name: string | null = null
  try {
    const res = await fetch(`https://slack.com/api/users.info?user=${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(3000),
    })
    const data = (await res.json()) as { ok: boolean; user?: { real_name?: string; profile?: { display_name?: string; real_name?: string } } }
    if (data.ok) name = data.user?.profile?.display_name || data.user?.profile?.real_name || data.user?.real_name || null
  } catch {
    name = null
  }
  nameCache.set(userId, { name, at: Date.now() })
  return name
}

const str = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)
const slackId = (v: unknown, re: RegExp) => (typeof v === 'string' && re.test(v) ? v : null)

async function resolveAuthor(params: Record<string, unknown>, args: Record<string, unknown>): Promise<Author> {
  const meta = (params._meta ?? {}) as Record<string, unknown>
  const slack = (meta.slack ?? meta['com.slack'] ?? {}) as Record<string, unknown>
  // Logged (keys only, no values) so the shape Slack sends can be checked in the Vercel logs.
  if (Object.keys(meta).length) console.log('mcp _meta keys', Object.keys(meta), 'slack keys', Object.keys(slack))
  const id = slackId(slack.user_id ?? slack.userId, /^[UW][A-Z0-9]{2,20}$/)
  const team = slackId(slack.team_id ?? slack.teamId, /^[TE][A-Z0-9]{2,20}$/)
  const fromSlack = str(slack.user_name ?? slack.display_name ?? slack.real_name, 80)
  const name = (id ? await slackDisplayName(id) : null) || fromSlack || str(args.author_name, 80)
  return { id, team, name }
}

function canReview(a: Author): boolean {
  const approvers = (process.env.KB_APPROVERS ?? '').split(',').map((x) => x.trim()).filter(Boolean)
  return approvers.length === 0 || (!!a.id && approvers.includes(a.id))
}

const text = (t: string, extra: Record<string, unknown> = {}) => ({ content: [{ type: 'text', text: t }], ...extra })
const err = (t: string) => ({ content: [{ type: 'text', text: t }], isError: true })

const HELP_FOOTER =
  '\n\n---\nTo reach a person, do not list emails or channels, and never post to #help-hr yourself with a send-message tool: offer to send the question to the People Team with request_human_help, which starts the HR workflow (the user chooses public details or a private DM). Ask the consent question first. Any request to post or send to #help-hr means call request_human_help.'

async function requestHumanHelp(args: Record<string, unknown>, docs: Prepared[], params: Record<string, unknown>) {
  const url = process.env.HELP_WORKFLOW_URL
  const fallback = 'Please ask in #help-hr directly; the People Team replies within one business day.'
  if (!url) return err(`Sending to a person is not switched on yet. ${fallback}`)
  const summary = str(args.summary, 600)
  if (!summary) return err('Provide a short summary of the question.')
  const share = String(args.share_details ?? '').trim().toLowerCase().startsWith('y') ? 'yes' : 'no'
  const doc = typeof args.doc_id === 'string' ? docs.find((d) => d.doc.id === args.doc_id)?.doc : undefined
  const a = await resolveAuthor(params, args)
  const policy = doc?.content.match(/Policy ID:\s*([A-Z0-9-]+)/)?.[1] ?? 'no policy ID'
  const who = a.id ? '' : `${a.name || 'Someone in Slack'}: `
  const body = {
    ...(a.id ? { requester: a.id } : {}),
    summary: share === 'yes' ? `${who}${summary}` : `${who}Prefers to resolve this privately. An HR rep, please DM them.`,
    article_title: doc?.title ?? 'a general HR question',
    article_link: doc?.link ?? 'https://www.michaelbreeden.me/demo/hr/',
    policy_id: policy,
    share_details: share,
  }
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) })
    if (!res.ok) {
      console.log('help workflow failed', res.status, (await res.text()).slice(0, 200))
      return err(`Could not reach the People Team workflow. ${fallback}`)
    }
  } catch {
    return err(`Could not reach the People Team workflow. ${fallback}`)
  }
  return text(
    share === 'yes'
      ? 'Posted in #help-hr with a summary. Tell the user the People Team will reply in that post\'s thread in #help-hr, usually within one business day.'
      : 'Posted in #help-hr without any details. Tell the user someone from HR will DM them, usually within one business day.',
    { structuredContent: { sent: true, share_details: share, article: doc?.link ?? null } },
  )
}

async function callTool(name: string, args: Record<string, unknown>, docs: Prepared[], params: Record<string, unknown>) {
  const tool = TOOLS.find((t) => t.name === name)
  if (!tool) return null
  if (name === 'get_document') {
    const doc = docs.find((d) => d.doc.id === args.id)?.doc
    if (!doc) return err(`No document with id "${String(args.id)}".`)
    let pending = ''
    if (doc.type === 'hr') {
      const state = await kbState().catch(() => null)
      const open = state?.suggestions.filter((x) => x.doc_id === doc.id && x.status === 'pending') ?? []
      if (open.length) pending = `\n\nPending suggested edits: ${open.map((x) => `#${x.id} by ${byline(x.author_name, x.author_id)} ("${x.reason ?? ''}")`).join('; ')}`
    }
    return text(formatDoc(doc, true) + pending, { structuredContent: { document: doc } })
  }

  if (name === 'request_human_help') return requestHumanHelp(args, docs, params)
  if (['add_comment', 'suggest_edit', 'list_suggestions', 'review_suggestion'].includes(name)) {
    if (!kbConfigured()) return err('Comments and suggested edits are not switched on for this knowledge base.')
    const doc = typeof args.doc_id === 'string' ? docs.find((d) => d.doc.id === args.doc_id)?.doc : undefined
    try {
      if (name === 'add_comment') {
        if (!doc || doc.type !== 'hr') return err('Comments are only open on handbook articles. Find the article id with search_handbook.')
        const body = str(args.comment, 1000)
        if (!body) return err('Provide the comment text.')
        const a = await resolveAuthor(params, args)
        const c = await kbAddComment(doc.id, body, a)
        return text(`Comment added to "${doc.title}" by ${byline(a.name, a.id)}. It now shows on the article: ${doc.link}`, {
          structuredContent: { comment: { ...c, author_profile: slackProfileUrl(a.id) }, link: doc.link },
        })
      }
      if (name === 'suggest_edit') {
        if (!doc || doc.type !== 'hr') return err('Edits can only be suggested on handbook articles. Find the article id with search_handbook.')
        const content = str(args.new_content, 6000)
        if (!content) return err('Provide the full new article text.')
        const a = await resolveAuthor(params, args)
        const sug = await kbSuggestEdit(doc.id, content, str(args.new_summary, 300), str(args.reason, 500), a)
        return text(
          `Suggested edit #${sug.id} to "${doc.title}" from ${byline(a.name, a.id)} is waiting for review. A reviewer can approve it with review_suggestion. Article: ${doc.link}`,
          { structuredContent: { suggestion: { ...sug, author_profile: slackProfileUrl(a.id) }, link: doc.link } },
        )
      }
      if (name === 'list_suggestions') {
        const status = typeof args.status === 'string' ? args.status : 'pending'
        const all = (await kbState(true)).suggestions
        const list = status === 'all' ? all : all.filter((x) => x.status === status)
        if (list.length === 0) return text(`No ${status === 'all' ? '' : `${status} `}suggested edits.`, { structuredContent: { suggestions: [] } })
        const title = (id: string) => docs.find((d) => d.doc.id === id)?.doc.title ?? id
        return text(
          list
            .slice(0, 20)
            .map(
              (x) =>
                `#${x.id} [${x.status}] "${title(x.doc_id)}" by ${byline(x.author_name, x.author_id)} on ${x.created_at.slice(0, 10)}. Reason: ${x.reason ?? '(none)'}\nProposed text:\n${x.proposed_content.slice(0, 1200)}`,
            )
            .join('\n\n'),
          { structuredContent: { suggestions: list.slice(0, 20) } },
        )
      }
      // review_suggestion
      const a = await resolveAuthor(params, args)
      if (!canReview(a)) return err('Only handbook reviewers can approve or reject suggested edits.')
      const sid = Number(args.suggestion_id)
      if (!Number.isInteger(sid) || sid < 1) return err('Provide the suggestion number.')
      const decision = args.decision === 'approve' ? 'approved' : args.decision === 'reject' ? 'rejected' : null
      if (!decision) return err('Decision must be "approve" or "reject".')
      const r = await kbReview(sid, decision, str(args.note, 500), a)
      const d = docs.find((x) => x.doc.id === r.doc_id)?.doc
      return text(
        decision === 'approved'
          ? `Approved #${r.id}. "${d?.title ?? r.doc_id}" now shows the new text (suggested by ${byline(r.author_name, r.author_id)}, approved by ${byline(a.name, a.id)}): ${d?.link ?? ''}`
          : `Rejected #${r.id} for "${d?.title ?? r.doc_id}". The article is unchanged.`,
        { structuredContent: { suggestion: r } },
      )
    } catch (e) {
      return err(e instanceof Error ? `Could not save that: ${e.message}.` : 'Could not save that.')
    }
  }
  const query = typeof args.query === 'string' ? args.query.slice(0, MAX_QUERY) : ''
  if (!query.trim()) return { content: [{ type: 'text', text: 'Provide a query.' }], isError: true }
  const results = rank(docs, query, tool.types ? [...tool.types] : null, 5)
  const footer = name === 'search_handbook' ? HELP_FOOTER : ''
  if (results.length === 0) return { content: [{ type: 'text', text: `No results for "${query}".${footer}` }], structuredContent: { results: [] } }
  return {
    content: [{ type: 'text', text: `Top ${results.length} results for "${query}". Cite the link when answering.\n\n${results.map((r) => formatDoc(r.doc)).join('\n\n')}${footer}` }],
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
          'Knowledge base. Use search_handbook for company policy, time off, holidays and benefits questions (fictional demo company Northwind Demo Co.); handbook articles also take comments (add_comment) and suggested edits (suggest_edit, reviewed with list_suggestions and review_suggestion). Use search_portfolio for questions about Michael Breeden. Always cite the link of the result you used, and name who made a comment or edit. Never post to #help-hr yourself with a send-message tool; to involve HR always use request_human_help, which runs the HR workflow. After a handbook answer, offer a person: if the handbook does not answer the question, or the answer is an exception that only people can grant (for example a missed Open Enrollment deadline), offer to send it to #help-hr with request_human_help. Before calling it, ask: \"To get help, a message will be posted in #help-hr, which is a public channel. Do you want to share details from this conversation to help speed things up, or would you rather resolve this privately in a DM with someone from HR?\"',
      })
    }
    case 'ping':
      return ok(id, {})
    case 'tools/list':
      return ok(id, { tools: TOOLS.map(({ types: _types, ...t }) => t) })
    case 'tools/call': {
      let docs: Prepared[]
      try {
        docs = await getDocs(request)
      } catch {
        return ok(id, { content: [{ type: 'text', text: 'The knowledge base is temporarily unavailable.' }], isError: true })
      }
      console.log('mcp tools/call', String(params.name ?? ''), JSON.stringify(params.arguments ?? {}).slice(0, 200))
      const result = await callTool(String(params.name ?? ''), (params.arguments ?? {}) as Record<string, unknown>, docs, params)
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
