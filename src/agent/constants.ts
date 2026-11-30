export interface Msg {
  role: 'user' | 'assistant'
  content: string
}

export const SUGGESTIONS = [
  'What has Michael built with Slackbot and MCP?',
  'How does Michael keep AI answers grounded?',
  'What AI tools and models does Michael use?',
  'How do I contact Michael?',
]

export const MAX_CHARS = 500
