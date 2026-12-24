# michaelbreeden.me

Personal portfolio site for Michael Breeden — Solution Design Architect at Slack (Salesforce), building integrations and MCP tools for enterprise customers.

## Stack

- [Vite](https://vite.dev/) + React + TypeScript
- Plain CSS in `src/zine.css`, artwork in `public/zine/art` (drawn by `scripts/zine`)

## The zine

The home page is a photocopied punk zine: a cover, a contents list, then one page at a time. `src/zineView.ts` handles the page turns, arrow keys, swipes, the back button and the "one long page" view. Every page has its own link (`/#one-button`), and without JavaScript they are simply stacked. The short copy beside each flyer is in `src/data/zine.ts`; the write-ups come from `src/data/projects.ts`. `/shows` lists the nights in `src/data/shows.ts`; it is linked only from the footer. Its poster and link preview are drawn by `scripts/zine/poster.html`.

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

The build also pre-renders the page into `dist/index.html` (`src/entry-server.tsx` + `scripts/prerender.mjs`) so crawlers and link previews see real content without running JavaScript. Outputs a static site to `dist/`, ready to deploy to any static host (Hostinger, Vercel, Netlify, GitHub Pages, etc.).

## Résumé

`public/Michael-Breeden-Resume.pdf` is printed from `resume/resume.html` (Letter, Carlito font). Edit the HTML, then print it to PDF with Chromium and check it still fits two pages.

## Search API

`api/search.ts` is a public, keyless search over the site's content, built for a Slack enterprise search connector. The build writes `dist/search-index.json` from the same data files as the pages (`src/data/search.ts`), so it can only return what the site already publishes. Ranking is keyword-based with prefix and one-typo tolerance (Slack rewrites queries before a connector sees them). Results use Slack's result fields: `external_ref`, `title`, `description` (300 chars max), `link`, `date_updated`, `content`.

```
GET  /api/search?q=mcp+slackbot&type=project,faq&limit=10
POST /api/search   {"query": "mcp slackbot", "filters": {"type": ["project"]}, "limit": 10}
GET  /api/search?filters        # the "type" multi_select filter definition
```

Limits: 50 results, 200-char queries, 120 requests/min per client. Test with `npm run build && npm run test:search`.

## MCP server

`api/mcp.ts` is a remote MCP server (Streamable HTTP, stateless, JSON responses) over the same index as `/api/search`, for Slackbot or any MCP client. Tools, all read-only: `search_handbook` (the temporary demo HR content), `search_portfolio`, and `get_document`. Shared search code lives in `api/_lib/search-core.ts`.

Demo handbook articles (`hr-*`) also take comments and suggested edits: `add_comment`, `suggest_edit`, `list_suggestions`, `review_suggestion`. They are stored in Supabase (`kb_comments`, `kb_suggestions`, `kb_overrides`), reachable only through `kb_*` SQL functions that also require `KB_SECRET`. Approved edits replace the article in search, MCP and the hidden `/demo/hr/` page (which reads `/api/kb`). Authors come from Slack (`_meta.slack.user_id` with Auth Type **Slack identity**), with the display name from `users.info` when `SLACK_BOT_TOKEN` (scope `users:read`) is set; otherwise the client's `author_name`. Optional `KB_APPROVERS` (comma-separated Slack user ids) limits who can approve. The hidden page has a comment form for anyone, and an admin mode (open `/demo/hr/#admin=<KB_ADMIN_KEY>` once; the key is kept in that browser) to delete comments and approve or reject suggested edits, served by `/api/kb`. Clear the demo with `select kb_reset();` in the Supabase SQL editor.

Slack app setup: **Features > MCP Servers**, URL `https://www.michaelbreeden.me/api/mcp`, Auth Type **No auth** (the content is public). Setting `SLACK_SIGNING_SECRET` in Vercel makes the server reject requests without a valid Slack signature. Test with `npm run build && npm run test:mcp`.

## Site agent

`api/chat.ts` is a Vercel Function that answers questions about the work using Gemini, grounded only in `/brief.md`. The brief is generated at build time from the same data files that render the site (`src/data/brief.ts`), so the agent and the pages cannot disagree. It has an origin check, per-client rate limit, daily cap, input limits, a banned-name filter on replies, and model fallback on 5xx (never on 429), mirroring the Gluten-Free Beer Index sommelier.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Switches the agent on. Without it the section tells visitors the agent is off and shows the email. |
| `GEMINI_MODEL` | Optional primary model (defaults to `gemini-3.5-flash-lite`, with fallbacks). |
| `AGENT_DAILY_CAP` | Optional per-instance daily request cap (default 400). |

`GET /api/chat` is a health check (key configured, brief readable). `npm run test:agent` runs the function against a local mock of Gemini with no key or network.

## Editing content

Project cards, Trailhead stats, certifications, and skills all live in [`src/data/projects.ts`](src/data/projects.ts) — edit that file to update content without touching component code.

## TODO

### Client-work project cards — next steps per project

These three cards can't link to a live demo or repo (customer work), so each now shows a
redacted architecture diagram instead (`src/components/ArchDiagram.tsx`, wired up via the
`diagram` field on each project in `src/data/projects.ts`). The diagrams are intentionally
generic — no client names, real data, or actual screens. To make them (or the written
descriptions) more specific and impressive without crossing that line, go back to whichever
session built each project and ask it to summarize the following, then bring the answers back
here so they can be worked in:

- **Slack ↔ Salesforce Case Sync**
  - Any interesting technical decisions worth naming (retry/error handling, conflict
    resolution when both sides edit at once, which Salesforce objects/fields are touched)
  - Whether a fully redacted demo (dummy data, no client branding) could realistically be
    recorded and hosted
  - Current status of the security/admin approval process, so the copy stays accurate
- **Conversational Slack Analytics**
  - What categories of questions the dashboard/MCP server actually answers (generic
    capability names, not real query examples with client data)
  - The MCP tool list at a high level, to expand the diagram beyond "Engine"
  - Anything about the test coverage or documentation worth a specific callout
- **Live Event Engagement App (trivia)**
  - How the anti-cheat timing safeguard actually works, described generically (the
    technique, not client-specific implementation detail)
  - The scoring logic at a high level
  - Current rollout status, so the copy stays accurate

### Other deferred items

- **About/story section**: consider adding a fuller narrative About section beyond the hero blurb — deferred for now.
- Trailhead badge/point/trail counts in `src/data/projects.ts` (`stats`) are maintained by hand — no auto-sync (Salesforce has no public API for this; the public Trailblazer profile undercounts due to employee-gated badges).
