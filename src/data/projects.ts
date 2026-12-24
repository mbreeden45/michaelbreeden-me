import type { DiagramKey } from '../components/ArchDiagram'

export interface CustomerProject {
  slug: string
  tag: string
  title: string
  need: string
  built: string
  why: string
  timeLabel: string
  buildTime: string
  status: string
  stack: string[]
  diagram: DiagramKey
  /** Shown as a full card on the home page; the rest are listed compactly there. */
  featured?: boolean
  /** A public link that shows the work in use. */
  watch?: { label: string; url: string }
  /** Step-by-step description for the project's own page. */
  howItWorks: string[]
  /** What was learned, what is still open, and what is deliberately not claimed. */
  notes: string[]
}

export interface PersonalProject {
  title: string
  /** Screenshot of the live app, 1200x750, in public/builds. */
  image: string
  imageAlt: string
  /** One line for the compact home page card. */
  short: string
  description: string
  stack: string[]
  demoUrl: string
}

// Ordered by relevance to deployment / forward-deployed work.
export const customerProjects: CustomerProject[] = [
  {
    slug: 'enterprise-grid-guest-reactivation',
    featured: true,
    tag: 'Enterprise Grid / Identity · Proof of concept',
    title: 'Self-Service Guest Reactivation for Enterprise Grid',
    need: "At a Fortune 50 semiconductor company, bringing back a deactivated Single-Channel Guest and adding them to a private channel needed an Org Admin to reactivate the account and join the private channel themselves. That was slow, created admin tickets, and put admins in channels they shouldn't see.",
    built:
      'A Slack app where any member opens the Home tab, clicks Reactivate & Assign Guest, enters the guest\'s email and picks a channel. The app finds the guest, reactivates them as a Single-Channel Guest in that channel in one call, and confirms by DM, without an admin joining the channel.',
    why: 'Turns an admin ticket into a self-service form, and keeps admins out of private channels they have no reason to see.',
    timeLabel: 'Stage',
    buildTime: 'Working proof of concept',
    status: 'Handed off to the customer',
    stack: ['Python', 'Slack Bolt for Python', 'Socket Mode', 'Slack Web API (admin.*)', 'SCIM v2', 'Slack CLI', 'Block Kit (App Home + modals)'],
    diagram: 'guestReactivation',
    howItWorks: [
      'Find the guest: the app tries users.lookupByEmail first, then falls back to a SCIM directory search, because deactivated users usually cannot be found through the Web API. users.info confirms guest status.',
      'Right workspace: admin.conversations.getTeams finds the workspace that owns the channel, so the guest lands in the right place no matter where the requester is.',
      'One call to reactivate and place: admin.users.assign reactivates the guest as a Single-Channel Guest and puts them in the channel.',
      'Already-active guests: admin.conversations.invite adds a user to a private channel without the caller being a member, which is what takes the admin out of the process.',
      'The requester gets a confirmation DM.',
      'Three credentials: a bot token for the UI, an app-level token for Socket Mode, and an Org Admin user token for the privileged calls, so members trigger the action without holding admin rights themselves.',
      "Least privilege: every scope was checked against the customer's existing production app. The feature fits entirely within scopes that app already has, so it needs no new scope review.",
      "Policy-driven UX: an active Single-Channel Guest is never moved to a different channel; the form tells the requester to work with an admin instead. Unknown emails point to the customer's own Invite external guest flow.",
      'Errors written for people: users see a plain-language explanation, a pointer to an admin, and a short reference code. Raw API errors go only to the app logs.',
    ],
    notes: [
      'Tested end to end on an Enterprise Grid org with a real deactivated Single-Channel Guest: the guest was reactivated, kept their guest status, and was added to a private channel without an admin joining it.',
      'Edge cases found in live testing and fixed: org-wide installs send team: null in interaction payloads; SCIM does not always mark Single-Channel Guests as guests; inviting after admin.users.assign fails because the guest is already in their one channel; Python 3.9 compatibility.',
      'Wrote an exec-level one-pager covering the architecture, scopes, and what is needed before production: authorization, audit attribution, token handling and hosting.',
      "Handed off as a codebase the customer's team can build from. It is a proof of concept, not a production deployment, so no usage numbers are claimed.",
    ],
  },
  {
    slug: 'slackbot-codex-plugin-mcp',
    featured: true,
    tag: 'Agentic / MCP · Proof of concept',
    title: 'Slackbot ↔ Codex Plugin via MCP',
    need: 'A major enterprise software company had built a Codex plugin and wanted it usable from Slack.',
    built:
      "An MCP server on AWS Lambda that queues each request to a Mac worker, which runs the customer's installed Codex plugin read-only through a closed allowlist and replies in Slack. The Mac only makes outbound connections: no tunnel and no open ports.",
    why: "Shows Slackbot can reach a customer's own plugin and act on it, without opening an inbound path into anyone's machine.",
    timeLabel: 'Call to demo',
    buildTime: 'Same day',
    status: 'Active sales cycle',
    stack: ['Node.js', 'MCP', 'AWS Lambda', 'SQS', 'DynamoDB', 'SSM', 'IAM', 'Codex CLI', 'macOS LaunchAgent', 'Slack manifest and CLI'],
    diagram: 'asyncJobs',
    howItWorks: [
      'The path: Slackbot calls an MCP server on AWS Lambda, which puts a job on an SQS queue. A worker on a Mac, running as a LaunchAgent, picks the job up and runs it through Codex and the plugin, and the reply goes back to Slack. DynamoDB holds the job state.',
      'No inbound connections: the Mac only makes outbound calls to AWS, so there is no tunnel and no open port to defend, which is a smaller surface for a security review.',
      'Security gating: Slack request signatures are verified (HMAC, with a five-minute replay window). The machine is chosen from the verified Slack user ID, never from anything the caller types. Codex runs read-only, and the plugin exposes a closed allowlist of ten actions. Out-of-scope requests are rejected and logged in the Codex session.',
      'Audit trail: each request creates a Codex session that shows up in the desktop app, and the session ID appears in the Slack reply, so a reviewer can see what was asked, what was done and what was refused.',
      'Async pattern: Slack gives a tool call about 40 seconds. If the Mac finishes in time, the answer comes back in the same reply; otherwise a Check status button picks it up, so nobody watches a spinner.',
      "The real plugin: the worker calls the customer's actual installed plugin, not a stand-in. The plugin belongs to the customer, so this page describes only the pattern.",
    ],
    notes: [
      'Typical runs take about 8 to 15 seconds, with a median around 11 seconds. I did not measure a direct-Codex baseline, so no latency difference is claimed either way.',
      'Limits: the Mac has to be online and signed in to AWS. An expired AWS login silently stalled jobs until I signed in again, which is exactly the kind of operational question a reviewer should ask.',
      'What I learned: with five connectors, Slackbot got confused and called tools that did not exist. A narrow, closed tool list fixed that.',
      'This is a demo, not a production deployment, and there are no usage or adoption numbers.',
    ],
  },
  {
    slug: 'slackbot-tableau-next-pre-call-brief',
    tag: 'Agentic / MCP · Proof of concept',
    title: 'Slackbot + Tableau Next Pre-Call Brief',
    need: "A manufacturer's field sales reps wanted a customer brief before every meeting without hunting through dashboards and records: account performance, product mix, and open pipeline in one place.",
    built:
      'A Slackbot skill that confirms the account in Salesforce, matches contacts to that account to prevent duplicates, queries Tableau Next over MCP, and builds a standard canvas, plus a Workflow Builder form that hands Slackbot structured inputs. Tested on real Salesforce data; found exact-name matching, empty-result, and canvas-size limits and designed around each.',
    why: 'Shows how a Slack-first brief can draw on Salesforce and Tableau Next in one pass, and which limits to plan for before a build.',
    timeLabel: 'Stage',
    buildTime: 'Proof of concept',
    status: 'Discovery',
    stack: ['Slackbot skill', 'Workflow Builder', 'Canvas', 'Tableau Next (MCP)', 'Salesforce'],
    diagram: 'preCallBrief',
    howItWorks: [
      'With the customer\'s sales operations, enablement and CRM leads, I scoped three workflows: the pre-call brief, a customer-facing deck, and mobile data capture.',
      'A Workflow Builder form passes structured inputs to Slackbot, so the brief generates without back-and-forth.',
      'A Slackbot skill confirms the account in Salesforce and matches contacts to that account\'s contact records so duplicates are not created.',
      'The skill queries Tableau Next semantic models through MCP and builds a standardized canvas with a contents list.',
      'For handoff, a build-approach document covers entry criteria, risks and tracking options, and I answered the customer\'s admin questions on Slackbot permissions by Salesforce object.',
    ],
    notes: [
      'Testing against real Salesforce data surfaced exact-name matching, empty-result and canvas-size limits; each was designed around.',
      'Tableau dashboards did not yet embed in a canvas from a workflow, and the underlying data model was still being built.',
      'It is a proof of concept in discovery: no production launch, adoption data or measured business result is claimed.',
    ],
  },
  {
    slug: 'conversational-slack-analytics-mcp',
    tag: 'Agentic / MCP',
    title: 'Conversational Slack Analytics',
    need: "Users wanted channel analytics quickly and in natural language. The customer didn't want to grant analytics roles to everyone who asks, and Slack's built-in analytics only show above certain thresholds, such as channels over 50 people.",
    built:
      'A custom Slack app with a live dashboard, extended into an MCP server so Slackbot answers the same questions conversationally. Tested and documented.',
    why: 'Anyone can ask in plain language, with no analytics role to hand out and no built-in size threshold in the way.',
    timeLabel: 'Call to demo',
    buildTime: 'Same day',
    status: 'Active sales cycle',
    stack: ['Node.js', 'MCP', 'Slack Bolt SDK'],
    diagram: 'analytics',
    howItWorks: [
      'A custom Slack app with slash commands and a live dashboard reads channel activity through one engine.',
      'The same engine is exposed as an MCP server, so Slackbot answers the same analytics questions in plain language.',
      'Nobody needs an analytics role, and answers are not held back by the size thresholds in built-in analytics, such as channels over 50 people.',
    ],
    notes: [
      'Built and demoed the same day, with automated tests and documented scope.',
      'It is a proof of concept, so there are no usage or adoption figures to report yet.',
    ],
  },
  {
    slug: 'slack-salesforce-case-sync',
    tag: 'Enterprise Integration',
    title: 'Slack ↔ Salesforce Case Sync',
    need: "One of the most valuable technology companies in the world wanted its customers to open Cases and use Case Comments in a Slack Connect channel, where they already work. Case Comments live in a custom object, so the out-of-the-box integration doesn't work, and Salesforce Channels don't work with Slack Connect.",
    built:
      'Showed what works out of the box first, then built only what was missing: a bidirectional integration that syncs Slack threads to Salesforce Cases and back in real time.',
    why: 'Fills a gap no out-of-the-box option covers, so customers can work their cases in Slack Connect.',
    timeLabel: 'Build time',
    buildTime: 'Same day, after ~4 weeks of discovery',
    status: 'Security and legal review',
    stack: ['Node.js', 'Slack Bolt', 'jsforce'],
    diagram: 'caseSync',
    howItWorks: [
      'I showed the customer what works out of the box first, then built only what was missing.',
      'A sync service links a Slack Connect thread to a Salesforce Case in both directions, in real time (Node.js, Slack Bolt, jsforce).',
      'Case Comments live in a custom object, which is why the out-of-the-box integration does not cover this need.',
      'A privacy gate keeps internal notes out of the customer-facing channel.',
    ],
    notes: [
      'Discovery took about four weeks; the build itself took a day.',
      'The work is now in security and legal review. No production launch or customer results are claimed.',
    ],
  },
  {
    slug: 'live-event-trivia-slack-app',
    featured: true,
    watch: { label: 'See it in the event video', url: 'https://www.instagram.com/reel/DgK-0Fwok6i/' },
    tag: 'Live Event Tech',
    title: 'F1 Las Vegas Grand Prix Live Trivia App',
    need: "A Salesforce team needed live trivia for its event at the F1 Las Vegas Grand Prix, hosted by Daniel Ricciardo, with Slack involved. Building it as a Slack app was my idea, from a single 30-minute call.",
    built:
      'A real-time trivia app built to survive failures during a live show: state saved on every change, fair scoring from one server clock, operator controls, 15 automated failure drills, and a documented paper fallback. About 6,900 lines of JavaScript.',
    why: 'Turned a passing comment on one call into the app that ran trivia live at the F1 Las Vegas Grand Prix and decided the winner, with a written paper backup in case it could not.',
    timeLabel: 'Call to demo',
    buildTime: 'Same day',
    status: 'Used live at the F1 Las Vegas Grand Prix',
    stack: ['Node.js', 'Slack Bolt', 'Block Kit', 'Redis'],
    diagram: 'trivia',
    howItWorks: [
      'Players answer in Slack through Block Kit messages, and a trivia engine scores them in real time with a live leaderboard.',
      'Built to survive failures during a live show: state is saved to Redis on every change, so a restart in the middle of a question resumes the same run, paused, with answers and scores intact. A Redis outage fails fast and is reported, and the app will not start without Redis, so it cannot quietly run without saved state. A single-worker lease stops a second copy of the app from splitting button taps, and rapid repeat taps on "Next" advance the question only once.',
      'Fairness by design: everyone\'s clock starts when the question posts, and both timestamps come from the app\'s own clock, so there is no clock-skew error between the server and Slack. Pause time is excluded from scores, ties on score and time share a place, and only correct or incorrect is shown publicly while choices stay private.',
      'Operator tooling: one control message in a private channel updates in place and shows the exact state. Missed DMs can be retried for only the players who did not get them, a question can be voided, a player can be forfeited with an explicit incorrect result, and a practice round runs before the real one.',
      'Testing and documentation: 15 automated failure drills, all passing, run as part of the project\'s check script, plus 27 scenario walkthroughs with 49 screenshots that show each branch of the contest and what the operator does. A UAT plan covers the real devices and venue network, and a decision log and risk assessment record the choices and open risks.',
      'A manual fallback kit: a printed question packet, a sealed answer key, score sheets, an incident log, and a written rule for when to switch to paper.',
    ],
    notes: [
      'Three iterations with the team before the event, built from a single 30-minute call.',
      'Daniel Ricciardo hosted the contest live. People played on iPads using the app, and it determined the winner. The app is visible in the event video posted by Daniel Ricciardo and Salesforce: https://www.instagram.com/reel/DgK-0Fwok6i/',
      'The failure drills were automated and ran offline; real-device and venue-network behavior had its own UAT plan, and no uptime or performance results are claimed.',
      'No attendance or engagement numbers are claimed.',
    ],
  },
]

export const personalProjects: PersonalProject[] = [
  {
    title: 'Gluten-Free Beer Index',
    image: '/builds/gf-beer.webp',
    imageAlt: 'Gluten-Free Beer Index home page: filters, search and beer cards with test evidence',
    short: 'About 240 beers, sorted by real test results, with an AI sommelier grounded in the list.',
    description:
      "A directory of about 240 gluten-free and low-gluten beers with the home-kit test results found for each, since \"gluten-free\" beer means four different things. Includes a Gemini-powered sommelier chat grounded in the catalog: it only recommends listed beers, quotes the test evidence, and never calls a beer \"safe.\" Built in a day with Claude.",
    stack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Gemini API'],
    demoUrl: 'https://gf-beer.michaelbreeden.me',
  },
  {
    title: 'MLB Ticket Generator',
    image: '/builds/tickets.webp',
    imageAlt: 'Ticket maker showing a Dodgers Opening Day ticket stub next to its customizer',
    short: 'Print-accurate ticket stubs from live MLB data.',
    description:
      'Renders and exports customizable, print-accurate MLB ticket stubs from live MLB Stats API data. In real use by real people.',
    stack: ['React', 'TypeScript'],
    demoUrl: 'https://tickets.michaelbreeden.me',
  },
  {
    title: 'Status Run Planner',
    image: '/builds/mileage.webp',
    imageAlt: 'Status Run Planner showing goal inputs and a route map',
    short: 'Plans the fastest or cheapest way to reach United elite status before a deadline.',
    description:
      "Plans the fastest or cheapest way to close a United MileagePlus status gap before a deadline. Starts from the goal, not a destination, and says so when a gap can't be closed. A deployed prototype built in three days, entirely from my phone with Claude.",
    stack: ['Next.js', 'React', 'TypeScript', 'MapLibre'],
    demoUrl: 'https://mileage.michaelbreeden.me',
  },
  {
    title: 'Agentforce Certification Trainer',
    image: '/builds/agentforce.webp',
    imageAlt: 'Agentforce trainer home screen with a choice of study modes',
    short: 'Study app with 364 exam-style questions and progress tracking.',
    description:
      'Study app with 364 exam-style questions and progress tracking, built to learn Agentforce concepts hands-on instead of just reading about them.',
    stack: ['React', 'TypeScript'],
    demoUrl: 'https://agentforce.michaelbreeden.me/',
  },
]

export interface Stat {
  num: string
  label: string
}

export const stats: Stat[] = [
  { num: '525', label: 'Trailhead badges' },
  { num: '201,050', label: 'Trailhead points' },
  { num: '45', label: 'Trails completed' },
  { num: 'Four-Star', label: 'Ranger rank' },
  { num: 'Innovator', label: 'Agentblazer status, 2026' },
]

export const statsNote =
  "Numbers reflect my full Trailhead history and are updated by hand. My public Trailblazer profile shows a lower count — some Salesforce-internal badges aren't visible outside the company."

export const badges: string[] = [
  'Salesforce Certified Administrator',
  'Salesforce Certified Slack Consultant',
  'Salesforce Certified AI Associate (2025)',
  'Claude Certified Associate: Foundations (Anthropic, 2026)',
  'In progress: Agentforce Specialist exam',
]

export const skills: string[] = [
  'Python',
  'JavaScript',
  'TypeScript',
  'Node.js',
  'React',
  'Slack Bolt SDK',
  'Slack Block Kit',
  'MCP server development',
  'Salesforce API (jsforce)',
  'Salesforce Flow & Workflow Builder',
]
