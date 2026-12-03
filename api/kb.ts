// demo-hr: the hidden /demo/hr/ page's backend.
//   GET  /api/kb                         comments, suggested edits and approved edits (public)
//   POST /api/kb {action:"comment", doc_id, body, name?}           anyone, from the site only
//   POST /api/kb {action:"whoami"}                                 is the X-KB-Admin key valid?
//   POST /api/kb {action:"delete_comment", id}                     admin only (X-KB-Admin header)
//   POST /api/kb {action:"review", id, decision:"approve"|"reject", note?}   admin only
// The admin key is KB_ADMIN_KEY in Vercel; the page keeps it in the browser after visiting /demo/hr/#admin=KEY.
import { timingSafeEqual } from 'node:crypto'
import { rateLimited } from './_lib/search-core.js'
import { kbAddComment, kbConfigured, kbDeleteComment, kbReview, kbState, slackProfileUrl } from './_lib/kb-store.js'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })

const DOC_ID = /^hr-[a-z0-9-]{1,80}$/
const ADMIN_NAME = 'Handbook admin'

function isAdmin(request: Request): boolean {
  const key = process.env.KB_ADMIN_KEY ?? ''
  const given = request.headers.get('x-kb-admin') ?? ''
  if (key.length < 16 || given.length !== key.length) return false
  return timingSafeEqual(Buffer.from(given), Buffer.from(key))
}

function sameSite(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return false
  const host = new URL(origin).host
  return (
    host === 'www.michaelbreeden.me' ||
    host === 'michaelbreeden.me' ||
    host === process.env.VERCEL_URL ||
    host === process.env.VERCEL_BRANCH_URL ||
    /^localhost(:\d+)?$/.test(host)
  )
}

// Separate, tighter limit for web comments: 10 per 10 minutes per client.
const commentHits = new Map<string, number[]>()
function commentLimited(request: Request): boolean {
  const fwd = request.headers.get('x-forwarded-for')
  const key = (fwd ? fwd.split(',')[0] : 'unknown').trim()
  const now = Date.now()
  const recent = (commentHits.get(key) ?? []).filter((t) => now - t < 600_000)
  recent.push(now)
  commentHits.set(key, recent)
  return recent.length > 10
}

const str = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)

export default {
  async fetch(request: Request): Promise<Response> {
    if (rateLimited(request)) return json({ error: 'rate_limited' }, 429)
    if (!kbConfigured()) return json({ configured: false, comments: [], suggestions: [], overrides: [] })

    if (request.method === 'GET') {
      try {
        const s = await kbState()
        const who = (name: string | null, id: string | null) => ({ name: name || (id ? `Slack user ${id}` : 'Someone in Slack'), profile: slackProfileUrl(id) })
        return json({
          configured: true,
          overrides: s.overrides.map((o) => ({ doc_id: o.doc_id, content: o.content, description: o.description, updated_at: o.updated_at, updated_by: who(o.updated_by_name, o.updated_by_id) })),
          comments: s.comments.map((c) => ({ id: c.id, doc_id: c.doc_id, body: c.body, created_at: c.created_at, author: who(c.author_name, c.author_id), via: c.author_team === 'TWEB' ? 'web' : 'slack' })),
          suggestions: s.suggestions.map((x) => ({
            id: x.id,
            doc_id: x.doc_id,
            status: x.status,
            reason: x.reason,
            proposed_content: x.proposed_content,
            created_at: x.created_at,
            author: who(x.author_name, x.author_id),
            reviewed_by: x.reviewed_at ? who(x.reviewed_by_name, x.reviewed_by_id) : null,
          })),
        })
      } catch {
        return json({ error: 'unavailable' }, 503)
      }
    }

    if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
    if (!sameSite(request)) return json({ error: 'forbidden' }, 403)
    let b: Record<string, unknown>
    try {
      b = (await request.json()) as Record<string, unknown>
    } catch {
      return json({ error: 'invalid_json' }, 400)
    }

    try {
      switch (b.action) {
        case 'whoami':
          return json({ admin: isAdmin(request) })
        case 'comment': {
          const docId = typeof b.doc_id === 'string' && DOC_ID.test(b.doc_id) ? b.doc_id : null
          const body = str(b.body, 1000)
          if (!docId || !body) return json({ error: 'Write a comment first.' }, 400)
          if (commentLimited(request)) return json({ error: 'Too many comments. Try again in a few minutes.' }, 429)
          const admin = isAdmin(request)
          const name = str(b.name, 80) ?? (admin ? ADMIN_NAME : null)
          // author_team "TWEB" marks comments left on the web page rather than in Slack.
          const c = await kbAddComment(docId, body, { id: null, team: 'TWEB', name: name ?? 'Guest' })
          return json({ ok: true, id: c.id })
        }
        case 'delete_comment': {
          if (!isAdmin(request)) return json({ error: 'Admins only.' }, 401)
          const id = Number(b.id)
          if (!Number.isInteger(id) || id < 1) return json({ error: 'Bad comment id.' }, 400)
          await kbDeleteComment(id)
          return json({ ok: true })
        }
        case 'review': {
          if (!isAdmin(request)) return json({ error: 'Admins only.' }, 401)
          const id = Number(b.id)
          const decision = b.decision === 'approve' ? 'approved' : b.decision === 'reject' ? 'rejected' : null
          if (!Number.isInteger(id) || id < 1 || !decision) return json({ error: 'Bad review request.' }, 400)
          await kbReview(id, decision, str(b.note, 500), { id: null, team: null, name: str(b.name, 80) ?? ADMIN_NAME })
          return json({ ok: true })
        }
        default:
          return json({ error: 'unknown_action' }, 400)
      }
    } catch (e) {
      return json({ error: e instanceof Error ? e.message : 'Could not save that.' }, 400)
    }
  },
}
