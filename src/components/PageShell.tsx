import type { ReactNode } from 'react'
import Footer from './Footer'
import Bar from './zine/Bar'

/** Layout for pages other than the home page. */
export default function PageShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="mast">
        <a href="/" aria-label="Michael Breeden, home">
          <img src="/zine/art/michael.webp" alt="" width={1500} height={398} />
          <img src="/zine/art/breeden.webp" alt="" width={1500} height={389} />
        </a>
        <nav className="slab" aria-label="Main">
          <a className="s" href="/work">Work</a> <a className="s b" href="/ai">AI</a> <a className="s c" href="/#contact">Contact</a>
        </nav>
      </header>
      <main>{children}</main>
      <Footer />
      <Bar />
    </>
  )
}
