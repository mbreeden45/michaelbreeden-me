import { aiAdvice, aiQa, aiQuote, personality } from './ai'
import { demoHr } from './demo-hr' // demo-hr
import { experience } from './experience'
import { faq } from './faq'
import { offers } from './offers'
import { badges, customerProjects, personalProjects, skills } from './projects'
import { SITE_URL } from './site'

/** One searchable item. Field names follow Slack's enterprise search result shape so a connector can pass them through. */
export interface SearchDoc {
  id: string
  type: SearchType
  title: string
  description: string
  content: string
  link: string
  date_updated: string
  keywords: string[]
}

export type SearchType = 'project' | 'side-project' | 'experience' | 'faq' | 'ai' | 'services' | 'about' | 'hr' // demo-hr

export const SEARCH_TYPES: { value: SearchType; label: string }[] = [
  { value: 'project', label: 'Customer projects' },
  { value: 'side-project', label: 'Side projects' },
  { value: 'experience', label: 'Experience' },
  { value: 'faq', label: 'FAQ' },
  { value: 'ai', label: 'AI practice' },
  { value: 'services', label: 'Services' },
  { value: 'about', label: 'About Michael' },
  { value: 'hr', label: 'HR (demo)' }, // demo-hr
]

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`)

/**
 * The public search index, published as /search-index.json and served by /api/search. Built from the same
 * data files as the pages, brief.md and llms.txt, so it only ever contains what the site already shows.
 */
export function buildSearchIndex(lastmod: string): SearchDoc[] {
  const date = lastmod.slice(0, 10)
  const docs: SearchDoc[] = []

  for (const p of customerProjects) {
    docs.push({
      id: `project-${p.slug}`,
      type: 'project',
      title: p.title,
      description: clip(`${p.why} ${p.built}`, 300),
      content: [
        `Need: ${p.need}`,
        `Built: ${p.built}`,
        `Why it matters: ${p.why}`,
        `${p.timeLabel}: ${p.buildTime}. Status: ${p.status}.`,
        `How it works: ${p.howItWorks.join(' ')}`,
        `Notes: ${p.notes.join(' ')}`,
        `Stack: ${p.stack.join(', ')}.`,
      ].join('\n'),
      link: `${SITE_URL}/work/${p.slug}`,
      date_updated: date,
      keywords: [p.tag, ...p.stack],
    })
  }

  for (const p of personalProjects) {
    docs.push({
      id: `side-${slugify(p.title)}`,
      type: 'side-project',
      title: p.title,
      description: clip(p.description, 300),
      content: `${p.description}\nStack: ${p.stack.join(', ')}.\nLive at ${p.demoUrl}`,
      link: p.demoUrl,
      date_updated: date,
      keywords: p.stack,
    })
  }

  for (const e of experience) {
    for (const r of e.roles) {
      docs.push({
        id: `experience-${slugify(`${e.company} ${r.title}`)}`,
        type: 'experience',
        title: `${r.title}, ${e.company}`,
        description: clip(`${r.dates} · ${e.location}. ${r.bullets[0] ?? ''}`, 300),
        content: `${r.title} at ${e.company} (${r.dates}, ${e.location}).\n${r.bullets.map((b) => `- ${b}`).join('\n')}`,
        link: `${SITE_URL}/#experience`,
        date_updated: date,
        keywords: [e.company, r.title],
      })
    }
  }

  docs.push({
    id: 'experience-credentials-and-skills',
    type: 'experience',
    title: 'Certifications, credentials and skills',
    description: clip(badges.join('; '), 300),
    content: `Certifications and progress: ${badges.join('; ')}.\nSkills: ${skills.join(', ')}.`,
    link: `${SITE_URL}/#community`,
    date_updated: date,
    keywords: ['certifications', 'credentials', 'skills', 'Trailhead'],
  })

  for (const f of faq) {
    docs.push({
      id: `faq-${slugify(f.q)}`,
      type: 'faq',
      title: f.q,
      description: clip(f.a, 300),
      content: f.a,
      link: `${SITE_URL}/ai#faq`,
      date_updated: date,
      keywords: [],
    })
  }

  for (const f of aiQa) {
    docs.push({
      id: `ai-${slugify(f.q)}`,
      type: 'ai',
      title: f.q,
      description: clip(f.a, 300),
      content: f.a,
      link: `${SITE_URL}/ai`,
      date_updated: date,
      keywords: ['AI'],
    })
  }

  for (const o of offers) {
    docs.push({
      id: `services-${slugify(o.title)}`,
      type: 'services',
      title: o.title,
      description: clip(o.body, 300),
      content: `${o.body}\nEvidence: ${o.evidence}`,
      link: `${SITE_URL}/#help`,
      date_updated: date,
      keywords: [],
    })
  }

  const about = personality.filter((line) => !/^Playful questions/.test(line))
  docs.push({
    id: 'about-personality-and-dodgers',
    type: 'about',
    title: 'About Michael: personality, Dodgers and side interests',
    description: clip(about.slice(0, 3).join(' '), 300),
    content: [...about, `On AI: "${aiQuote}"`, `Advice: ${aiAdvice}`].join('\n'),
    link: `${SITE_URL}/#community`,
    date_updated: date,
    keywords: ['about', 'personality', 'Dodgers', 'baseball', 'hobbies'],
  })

  // demo-hr: temporary fictional HR policies for a Slack enterprise search demo.
  for (const h of demoHr) {
    docs.push({
      id: `hr-${h.slug}`,
      type: 'hr',
      title: h.title,
      description: clip(h.description, 300),
      content: [h.policyId ? `Policy ID: ${h.policyId}` : '', ...h.content].filter(Boolean).join('\n'),
      link: `${SITE_URL}/demo/hr/#${h.slug}`,
      date_updated: date,
      keywords: ['HR', 'policy', 'people team', 'benefits', ...(h.policyId ? [h.policyId] : [])],
    })
  }

  return docs
}
