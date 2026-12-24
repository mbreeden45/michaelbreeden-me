import type { CustomerProject } from '../data/projects'

const FACES = ['slab', 'sten', 'cond']

/** Write-ups in the same style as the home page contents list. */
export default function WorkList({ projects, detail = false }: { projects: CustomerProject[]; detail?: boolean }) {
  return (
    <ol>
      {projects.map((p, i) => (
        <li key={p.slug}>
          <a href={`/work/${p.slug}`}>
            <b className="n">{i + 1}</b>
            <span>
              <span className={`${FACES[i % 3]} tt`}>{p.title}</span>
              {detail && <span className="ln">{p.why}</span>}
              <span className="ln stat">{p.status}</span>
            </span>
          </a>
        </li>
      ))}
    </ol>
  )
}
