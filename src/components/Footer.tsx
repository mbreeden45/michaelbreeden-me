import { EMAIL, GITHUB, LINKEDIN } from '../data/site'

export default function Footer({ home = false }: { home?: boolean }) {
  return (
    <footer>
      {home && <p><button type="button" className="view">Read it as one long page</button></p>}
      <p>
        <a href={`mailto:${EMAIL}`}>Email</a> <a href={LINKEDIN}>LinkedIn</a> <a href={GITHUB}>GitHub</a> <a href="/work">All work</a> <a href="/shows">Shows</a>
      </p>
      <p suppressHydrationWarning>
        © {new Date().getFullYear()} Michael Breeden. Last updated{' '}
        {new Date(__LAST_UPDATED__).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
      </p>
    </footer>
  )
}
