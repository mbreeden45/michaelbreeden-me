// Turns the stacked home page into a zine you flip through. Without JavaScript, or in "one long page" view,
// every page is simply stacked. index.html sets html.flip before first paint, so nothing jumps.

const VIEW_KEY = 'zine-view'

/** Anchors from the old site, so links people already have keep working. */
const MOVED: Record<string, string> = {
  work: 'contents',
  beyond: 'community',
  credentials: 'community',
  skills: 'experience',
  top: 'cover',
}

export function startZine(): () => void {
  const root = document.documentElement
  const pages = [...document.querySelectorAll<HTMLElement>('.pg')]
  const $ = (id: string) => document.getElementById(id)!
  const views = [...document.querySelectorAll<HTMLElement>('.view')]
  const title = document.title
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const stop = new AbortController()
  const on = { signal: stop.signal }
  const quiet = { signal: stop.signal, passive: true }
  let cur = 0
  let coverY = 0

  const flip = () => root.classList.contains('flip')

  function target(): HTMLElement {
    const id = location.hash.slice(1)
    if (MOVED[id]) history.replaceState(null, '', `#${MOVED[id]}`)
    const el = document.getElementById(MOVED[id] ?? id)
    return el?.closest('.pg') ? el : pages[0]
  }

  function label() {
    $('where').textContent = `${cur} / ${pages.length - 1}`
    ;($('prev') as HTMLButtonElement).disabled = cur === 0
    ;($('next') as HTMLButtonElement).disabled = cur === pages.length - 1
    document.title = flip() && cur ? `${pages[cur].dataset.t} | Michael Breeden` : title
  }

  /** The bar stays out of the way while the cover is on screen. */
  function bar() {
    const cover = pages[0].getBoundingClientRect().bottom > innerHeight * 0.4
    $('bar').hidden = flip() ? cur === 0 && scrollY < innerHeight * 0.6 : cover && scrollY < innerHeight * 0.6
  }

  /** Turn a sheet over its left edge: forwards lifts the old page off, backwards lays the earlier one on top. */
  function turn(from: HTMLElement, to: HTMLElement, y: number) {
    if (calm.matches || !from.animate) return
    const fwd = pages.indexOf(to) > pages.indexOf(from)
    const el = fwd ? from : to
    const back = scrollY
    const top = fwd ? -y : -back
    if (!fwd) from.classList.add('under')
    el.classList.add('turn')
    el.style.top = `${top}px`
    el.style.transformOrigin = `0 ${innerHeight / 2 - top}px`
    const flat = { transform: 'perspective(1800px) rotateY(0)' }
    const up = { transform: 'perspective(1800px) rotateY(-100deg)' }
    const a = el.animate(fwd ? [flat, up] : [up, flat], { duration: 380, easing: fwd ? 'ease-in' : 'ease-out' })
    a.onfinish = a.oncancel = () => {
      el.classList.remove('turn')
      el.style.top = el.style.transformOrigin = ''
      from.classList.remove('under')
      if (!fwd) scrollTo(0, back)
    }
  }

  function show(first = false) {
    const el = target()
    const to = Math.max(0, pages.indexOf(el.closest<HTMLElement>('.pg')!))
    if (!flip()) {
      cur = to
      if (first && location.hash) el.scrollIntoView({ behavior: 'instant' })
      label()
      bar()
      return
    }
    const y = scrollY
    const from = pages[cur]
    if (cur === 0) coverY = y
    pages.forEach((p) => p.getAnimations().forEach((a) => a.finish()))
    pages.forEach((p, i) => p.classList.toggle('on', i === to))
    const changed = to !== cur
    cur = to
    label()
    if (el !== pages[to]) el.scrollIntoView()
    else scrollTo(0, to === 0 && changed ? coverY : 0)
    if (changed && !first) {
      turn(from, pages[to], y)
      pages[to].focus({ preventScroll: true })
    }
    bar()
  }

  const go = (d: number) => {
    const p = pages[cur + d]
    if (p) location.hash = p.id === 'cover' ? 'contents' : p.id
  }

  function setView(v: 'flip' | 'scroll') {
    root.classList.toggle('flip', v === 'flip')
    history.scrollRestoration = v === 'flip' ? 'manual' : 'auto'
    for (const b of views) {
      const short = 'short' in b.dataset
      b.textContent = v === 'scroll' ? (short ? 'Flip through' : 'Flip through it instead') : short ? 'One long page' : 'Read it as one long page'
    }
    label()
  }

  for (const b of views) {
    b.addEventListener(
      'click',
      () => {
        const v = flip() ? 'scroll' : 'flip'
        try {
          localStorage.setItem(VIEW_KEY, v)
        } catch {
          // Private mode: the choice just lasts for this visit.
        }
        if (v === 'flip') cur = pages.reduce((k, p, i) => (p.getBoundingClientRect().top < innerHeight / 2 ? i : k), 0)
        const at = pages[cur]
        history.replaceState(null, '', cur ? `#${at.id}` : location.pathname)
        setView(v)
        pages.forEach((p) => p.classList.toggle('on', p === at))
        at.scrollIntoView({ behavior: 'instant' })
        bar()
      },
      on,
    )
  }

  $('prev').addEventListener('click', () => go(-1), on)
  $('next').addEventListener('click', () => go(1), on)
  addEventListener('hashchange', () => show(), on)
  addEventListener('scroll', bar, quiet)
  addEventListener(
    'keydown',
    (e) => {
      const t = e.target as HTMLElement
      if (!flip() || document.querySelector('.dock') || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || t.closest('input, textarea')) return
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    },
    on,
  )

  let start: Touch | null = null
  addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0]
      // The screen edges belong to the phone's own back gesture, and the chat sheet scrolls itself.
      const ours = flip() && e.touches.length === 1 && t.clientX > 28 && t.clientX < innerWidth - 28
      start = ours && !(e.target as Element).closest?.('input, [role=dialog], .bar') ? t : null
    },
    quiet,
  )
  addEventListener(
    'touchend',
    (e) => {
      if (!start) return
      const t = e.changedTouches[0]
      const dx = t.clientX - start.clientX
      if (Math.abs(dx) > 70 && Math.abs(t.clientY - start.clientY) < 45) go(dx < 0 ? 1 : -1)
      start = null
    },
    quiet,
  )

  setView(flip() ? 'flip' : 'scroll')
  show(true)
  return () => stop.abort()
}
