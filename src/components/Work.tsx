import { customerProjects } from '../data/projects'
import PersonalProjects from './PersonalProjects'
import ProjectCard from './ProjectCard'
import SectionHeading from './SectionHeading'
import TornDivider from './TornDivider'

const featured = customerProjects.filter((p) => p.featured)
const others = customerProjects.filter((p) => !p.featured)

export default function Work() {
  return (
    <section id="work" className="pt-4">
      <TornDivider />
      <div className="mx-auto max-w-4xl px-6 pt-8 pb-16">
        <SectionHeading
          index="01"
          title="Builder projects"
          subtitle="Proofs of concept built for customers, half of them from first call to working demo the same day. Customer details are redacted."
        />
        <div className="grid gap-6">
          {featured.map((p, i) => (
            <ProjectCard key={p.title} project={p} index={i} />
          ))}
        </div>
        <h3 className="mt-10 mb-3 font-display text-lg">More customer work</h3>
        <ul className="border-t-2 border-[var(--color-ink)] dark:border-[#3a3a3a]">
          {others.map((p) => (
            <li key={p.slug} className="border-b border-dashed border-[var(--color-ink)]/40 py-3 dark:border-[#3a3a3a]">
              <a
                href={`/work/${p.slug}`}
                className="font-display text-sm underline decoration-2 decoration-transparent underline-offset-4 hover:decoration-[var(--color-hot)]"
              >
                {p.title} →
              </a>
              <p className="mt-1 font-mono text-xs text-[var(--color-ink-soft)] dark:text-[#8a8a8a]">
                {p.tag} · {p.status}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm">
          <a href="/work" className="font-bold uppercase tracking-wide underline decoration-2 underline-offset-4 hover:text-[var(--color-hot)]">
            See all work →
          </a>
        </p>
        <PersonalProjects compact />
      </div>
    </section>
  )
}
