// demo-hr: comments, suggested edits and approved edits for the demo handbook, stored in Supabase.
// The kb_* tables have row-level security with no policies; the only way in is the kb_* SQL functions,
// and the write functions also require KB_SECRET (only its SHA-256 is stored in the database).

export interface KbComment {
  id: number
  doc_id: string
  body: string
  author_id: string | null
  author_team: string | null
  author_name: string | null
  created_at: string
}
export interface KbSuggestion {
  id: number
  doc_id: string
  proposed_content: string
  proposed_description: string | null
  reason: string | null
  status: 'pending' | 'approved' | 'rejected'
  author_id: string | null
  author_team: string | null
  author_name: string | null
  reviewed_by_id: string | null
  reviewed_by_name: string | null
  review_note: string | null
  reviewed_at: string | null
  created_at: string
}
export interface KbOverride {
  doc_id: string
  content: string
  description: string | null
  suggestion_id: number | null
  updated_by_id: string | null
  updated_by_name: string | null
  updated_at: string
}
export interface KbState {
  comments: KbComment[]
  suggestions: KbSuggestion[]
  overrides: KbOverride[]
}

const EMPTY: KbState = { comments: [], suggestions: [], overrides: [] }
const STATE_TTL_MS = 5_000
let cache: { state: KbState; at: number } | undefined

export const kbConfigured = () => Boolean(process.env.KB_SUPABASE_URL && process.env.KB_SUPABASE_KEY)

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${process.env.KB_SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: process.env.KB_SUPABASE_KEY ?? '',
      Authorization: `Bearer ${process.env.KB_SUPABASE_KEY ?? ''}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(6000),
  })
  const text = await res.text()
  if (!res.ok) {
    let message = `database error (${res.status})`
    try {
      const m = (JSON.parse(text) as { message?: string }).message
      if (m && /no pending suggestion|no comment with id|rate limit|too many pending|decision must/.test(m)) message = m
    } catch {
      /* keep the generic message */
    }
    throw new Error(message)
  }
  return JSON.parse(text) as T
}

export async function kbState(fresh = false): Promise<KbState> {
  if (!kbConfigured()) return EMPTY
  if (!fresh && cache && Date.now() - cache.at < STATE_TTL_MS) return cache.state
  const state = await rpc<KbState>('kb_state', {})
  cache = { state, at: Date.now() }
  return state
}

const invalidate = () => {
  cache = undefined
}

export interface Author {
  id: string | null
  team: string | null
  name: string | null
}

export async function kbAddComment(docId: string, body: string, a: Author) {
  const r = await rpc<KbComment>('kb_add_comment', {
    p_secret: process.env.KB_SECRET ?? '',
    p_doc_id: docId,
    p_body: body,
    p_author_id: a.id,
    p_author_team: a.team,
    p_author_name: a.name,
  })
  invalidate()
  return r
}

export async function kbSuggestEdit(docId: string, content: string, description: string | null, reason: string | null, a: Author) {
  const r = await rpc<KbSuggestion>('kb_suggest_edit', {
    p_secret: process.env.KB_SECRET ?? '',
    p_doc_id: docId,
    p_content: content,
    p_description: description,
    p_reason: reason,
    p_author_id: a.id,
    p_author_team: a.team,
    p_author_name: a.name,
  })
  invalidate()
  return r
}

export async function kbReview(id: number, decision: 'approved' | 'rejected', note: string | null, a: Author) {
  const r = await rpc<KbSuggestion>('kb_review', {
    p_secret: process.env.KB_SECRET ?? '',
    p_id: id,
    p_decision: decision,
    p_note: note,
    p_reviewer_id: a.id,
    p_reviewer_name: a.name,
  })
  invalidate()
  return r
}

export async function kbDeleteComment(id: number) {
  const r = await rpc<KbComment>('kb_delete_comment', { p_secret: process.env.KB_SECRET ?? '', p_id: id })
  invalidate()
  return r
}

/** A Slack profile link for a user id (opens the profile for anyone signed in to that workspace). */
export const slackProfileUrl = (id: string | null) => (id ? `https://app.slack.com/team/${id}` : null)

/** "Name (profile link)" for text, falling back to whatever we know. */
export function byline(name: string | null, id: string | null) {
  const who = name || (id ? `Slack user ${id}` : 'Someone in Slack')
  const url = slackProfileUrl(id)
  return url ? `${who} (${url})` : who
}
