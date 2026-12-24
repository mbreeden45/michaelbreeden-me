import { personalProjects } from '../data/projects'

/** Compact on the home page (one line each); full descriptions on /work. */
export default function PersonalProjects({ compact = false }: { compact?: boolean }) {
  return (
    <div className="mt-12">
      <h3 className="mb-1 font-display text-lg">Personal builds</h3>
      <p className="mb-4 text-sm text-[var(--color-ink-soft)] dark:text-[#c9c9c9]">
        Live and clickable. This is how I keep learning.
      </p>
      <ul className={`grid gap-x-4 gap-y-6 sm:gap-6 ${compact ? 'grid-cols-2' : 'sm:grid-cols-2'}`}>
        {personalProjects.map((p) => (
          <li key={p.title}>
            <a href={p.demoUrl} target="_blank" rel="noopener noreferrer" className="group block">
              <img
                src={p.image}
                alt={p.imageAlt}
                width={1200}
                height={750}
                loading="lazy"
                className="h-auto w-full border-2 border-[var(--color-ink)] shadow-[4px_4px_0_var(--color-ink)] dark:border-[#3a3a3a] dark:shadow-[4px_4px_0_#000]"
              />
              <h4 className="mt-3 font-display text-sm underline decoration-2 decoration-transparent underline-offset-4 group-hover:decoration-[var(--color-hot)]">
                {p.title} ↗
              </h4>
            </a>
            <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-soft)] dark:text-[#c9c9c9]">
              {compact ? p.short : p.description}
            </p>
            {!compact && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {p.stack.map((s) => (
                  <span
                    key={s}
                    className="border border-[var(--color-ink)] px-2 py-0.5 text-xs uppercase tracking-wide dark:border-[#3a3a3a] dark:text-[#c9c9c9]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="stamp mt-5 -rotate-1 text-base text-[var(--color-ink-soft)] dark:text-[#c9c9c9]">
        <span className="text-[var(--color-hot)]">*</span> Demo won&apos;t load? Corporate VPNs
        love blocking new domains. Try it off the VPN. (Yes, I&apos;ve been there.)
      </p>
    </div>
  )
}
