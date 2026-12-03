// demo-hr: read-only view of the demo handbook's comments, suggested edits and approved edits, for the
// hidden /demo/hr/ page. Writes only happen through the MCP tools in api/mcp.ts.
import { rateLimited } from './_lib/search-core.js'
import { kbConfigured, kbState, slackProfileUrl } from './_lib/kb-store.js'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' },
  })

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405)
    if (rateLimited(request)) return json({ error: 'rate_limited' }, 429)
    if (!kbConfigured()) return json({ configured: false, comments: [], suggestions: [], overrides: [] })
    try {
      const s = await kbState()
      const who = (name: string | null, id: string | null) => ({ name: name || (id ? `Slack user ${id}` : 'Someone in Slack'), profile: slackProfileUrl(id) })
      return json({
        configured: true,
        overrides: s.overrides.map((o) => ({ doc_id: o.doc_id, content: o.content, description: o.description, updated_at: o.updated_at, updated_by: who(o.updated_by_name, o.updated_by_id) })),
        comments: s.comments.map((c) => ({ id: c.id, doc_id: c.doc_id, body: c.body, created_at: c.created_at, author: who(c.author_name, c.author_id) })),
        suggestions: s.suggestions.map((x) => ({
          id: x.id,
          doc_id: x.doc_id,
          status: x.status,
          reason: x.reason,
          created_at: x.created_at,
          author: who(x.author_name, x.author_id),
          reviewed_by: x.reviewed_at ? who(x.reviewed_by_name, x.reviewed_by_id) : null,
        })),
      })
    } catch {
      return json({ error: 'unavailable' }, 503)
    }
  },
}
