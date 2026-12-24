// The short, plain-language version of each build, shown beside its flyer. The full detail lives in projects.ts.

export interface Feature {
  slug: string
  /** Page id on the home page, so every build has a shareable link: /#one-button */
  id: string
  nav: string
  client: string
  title: string
  problem: string
  delivered: string
  matters: string
  status: string
  watch?: { label: string; url: string }
}

export const features: Feature[] = [
  {
    slug: 'enterprise-grid-guest-reactivation',
    id: 'one-button',
    nav: 'One Button',
    client: 'for a Fortune 50 semiconductor company',
    title: 'One button for outside access',
    problem:
      'Bringing a guest back meant an Org Admin had to reactivate the account and join the private channel themselves. Then the ask grew to cover every outside request, guest or Slack Connect.',
    delivered:
      "A Slack app with one button. Enter an email and it checks the org's admin dashboard, works out whether the person is a guest or a Slack Connect contact, and picks the next step. New email? It explains both options and asks.",
    matters:
      'Nobody has to know the difference between a guest and Slack Connect before they ask. And bringing a guest back no longer pulls an admin into a private channel.',
    status: "Shipped to the customer's environment",
  },
  {
    slug: 'slackbot-tableau-next-pre-call-brief',
    id: 'pre-call-brief',
    nav: 'Pre-call brief',
    client: "for a manufacturer's field sales team",
    title: 'A customer brief before every meeting',
    problem:
      'Reps had to hunt through dashboards and records before each meeting to find account performance, product mix and open pipeline.',
    delivered:
      'A Slackbot skill that confirms the account in Salesforce, matches the contacts so nobody gets entered twice, pulls the numbers from Tableau Next and writes a standard brief in Slack.',
    matters:
      'What a rep needs before the meeting is in one place. I tested it on real Salesforce data, found the limits and designed around each one.',
    status: 'Shipped to the customer',
  },
  {
    slug: 'live-event-trivia-slack-app',
    id: 'f1-trivia',
    nav: 'F1 trivia',
    client: 'for a Salesforce event team',
    title: 'A quiz app built to survive a live show',
    problem:
      'The team needed live trivia at the F1 Las Vegas Grand Prix, hosted live, and wanted Slack involved. All I had to go on was one 30-minute call.',
    delivered:
      'A real-time trivia app inside Slack, with fair scoring from one clock, controls for the operator, 15 automated failure drills and a paper backup.',
    matters: 'Daniel Ricciardo hosted it live, people played on iPads, and the app decided the winner.',
    status: '',
    watch: { label: 'See it in the event video', url: 'https://www.instagram.com/reel/DgK-0Fwok6i/' },
  },
  {
    slug: 'slackbot-codex-plugin-mcp',
    id: 'slackbot-codex',
    nav: 'Slackbot meets Codex',
    client: 'for a major enterprise software company',
    title: 'Their AI tool, usable from Slack',
    problem: 'They had built their own Codex plugin and wanted people to be able to use it from Slack.',
    delivered:
      'A connection between Slackbot and the plugin, built on MCP. You ask in Slack, the plugin runs read-only from a short approved list of actions, and the answer comes back in Slack.',
    matters: "It proved Slackbot can use a customer's own tool without opening a way into anyone's machine.",
    status: 'First call to demo: same day. Now in an active sales cycle',
  },
]

export interface Listing {
  slug: string
  title: string
  problem: string
  delivered: string
  matters: string
  status: string
}

export const alsoPlaying: Listing[] = [
  {
    slug: 'conversational-slack-analytics-mcp',
    title: 'Analytics you can just ask for',
    problem: 'People wanted channel numbers fast, but the company did not want to hand out analytics access to everyone.',
    delivered: 'A dashboard in Slack, then the same data through Slackbot, so you can ask in plain language.',
    matters: 'Anyone can get an answer without an analytics role.',
    status: 'same-day demo, active sales cycle.',
  },
  {
    slug: 'slack-salesforce-case-sync',
    title: 'Support cases, worked from Slack',
    problem:
      'One of the most valuable tech companies in the world wanted its customers to work support cases in Slack. The standard integration could not do it.',
    delivered: 'A two-way sync between Slack threads and Salesforce Cases, building only the missing piece.',
    matters: 'Customers get help where they already work.',
    status: 'in security and legal review.',
  },
]

export interface TocRow {
  id: string
  title: string
  line: string
  stamp?: string
  /** Yellow stamp: shipped or used for real. */
  done?: boolean
}

export const toc: { heading: string; rows: TocRow[] }[] = [
  {
    heading: 'The work',
    rows: [
      { id: 'one-button', title: 'One button for outside access', line: 'Guest or Slack Connect? The app works it out.', stamp: 'Shipped', done: true },
      { id: 'pre-call-brief', title: 'A brief before every meeting', line: 'Slackbot pulls Salesforce and Tableau Next into one page.', stamp: 'Shipped', done: true },
      { id: 'f1-trivia', title: 'A quiz app built for a live show', line: 'F1 Las Vegas Grand Prix, hosted by Daniel Ricciardo.', stamp: 'Ran live', done: true },
      { id: 'slackbot-codex', title: 'Their AI tool, usable from Slack', line: 'Slackbot meets Codex over MCP, with no open ports.', stamp: 'Same-day demo' },
      { id: 'also-playing', title: 'Two more with customers now', line: 'Analytics you just ask for. Support cases worked from Slack.', stamp: 'In progress' },
      { id: 'demo-tapes', title: 'Demo tapes', line: 'Four apps I built on my own time.', stamp: 'All live' },
    ],
  },
  {
    heading: 'The person',
    rows: [
      { id: 'experience', title: 'Experience', line: 'Slack, Shift4, Autodesk / PlanGrid, Bluebeam.', stamp: '10+ years' },
      { id: 'help', title: 'What I can help with', line: 'Four things I do, each with something you can check.' },
      { id: 'community', title: 'Community and certifications', line: 'The ALS community I co-founded, plus my certifications.' },
      { id: 'ask', title: 'Ask me anything', line: 'An AI that answers from a written brief about my work.' },
      { id: 'contact', title: 'Contact', line: 'Bring a problem. Take a tab.' },
    ],
  },
]

/** One line per employer for the tour-date list; the full bullets come from experience.ts. */
export const tour: Record<string, { years: string; venue: string; line: string }> = {
  Slack: {
    years: '2020 to now',
    venue: 'Slack, Los Angeles',
    line: "Solution Design Architect since 2024. Leading Salesforce's own move off Chatter onto Slack, the largest and most complex Salesforce Channels rollout undertaken. Before that, Learning Architect: 25,000+ people trained.",
  },
  'Shift4 (formerly Appetize)': {
    years: '2019 to 2020',
    venue: 'Shift4, Los Angeles',
    line: 'Director of Client Education. New learning system with all-new content in 90 days.',
  },
  'Autodesk Construction Solutions / PlanGrid': {
    years: '2017 to 2019',
    venue: 'Autodesk / PlanGrid, Los Angeles',
    line: 'Professional Services Manager of the Year. Built the certified trainer program for 300+ trainers.',
  },
  'Bluebeam, Inc.': {
    years: '2016 to 2017',
    venue: 'Bluebeam, Pasadena',
    line: 'Software training, onsite and virtual, across the U.S. and Canada.',
  },
}
