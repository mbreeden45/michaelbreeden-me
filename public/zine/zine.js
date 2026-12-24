// One page at a time by default. Without this script, or in scroll view, every page is stacked.
;(() => {
  const root = document.documentElement
  const pages = [...document.querySelectorAll('.pg')]
  const $ = (id) => document.getElementById(id)
  const flip = () => root.classList.contains('flip')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const title = document.title
  let cur = 0
  let coverY = 0

  const target = () => document.getElementById(location.hash.slice(1)) || pages[0]
  const indexOf = (el) => Math.max(0, pages.indexOf(el.closest('.pg')))

  const next = document.createElement('p')
  next.className = 'nextup'
  $('zine').after(next)

  function label() {
    $('where').textContent = `${cur} / ${pages.length - 1}`
    $('prev').disabled = cur === 0
    $('next').disabled = cur === pages.length - 1
    const n = pages[cur + 1]
    next.innerHTML = ''
    if (n && cur) {
      const a = document.createElement('a')
      a.href = `#${n.id}`
      a.textContent = `Next: ${n.dataset.t}`
      next.append(a)
    }
    document.title = flip() && cur ? `${pages[cur].dataset.t} | ${title}` : title
  }

  function bar() {
    $('bar').hidden = pages[0].getBoundingClientRect().bottom > innerHeight * 0.4 && (!flip() || cur === 0)
  }

  // Turn a sheet over its left edge: forwards lifts the old page off, backwards lays the earlier one on top.
  function turn(from, to, y) {
    if (calm.matches || !from.animate) return
    const fwd = pages.indexOf(to) > pages.indexOf(from)
    const el = fwd ? from : to
    const back = scrollY
    const top = fwd ? -y : -back
    // Keep the page underneath in place while the earlier one lands on it.
    if (!fwd) from.classList.add('under')
    el.classList.add('turn')
    el.style.top = `${top}px`
    el.style.transformOrigin = `0 ${innerHeight / 2 - top}px`
    const flat = { transform: 'perspective(1800px) rotateY(0)' }
    const up = { transform: 'perspective(1800px) rotateY(-100deg)' }
    const done = () => {
      el.classList.remove('turn')
      el.style.top = el.style.transformOrigin = ''
      from.classList.remove('under')
      if (!fwd) scrollTo(0, back)
    }
    const a = el.animate(fwd ? [flat, up] : [up, flat], { duration: 380, easing: fwd ? 'ease-in' : 'ease-out' })
    a.onfinish = a.oncancel = done
  }

  function show(first) {
    const el = target()
    const to = indexOf(el)
    if (!flip()) {
      cur = to
      return label()
    }
    const y = scrollY
    const from = pages[cur]
    if (cur === 0) coverY = y
    from.getAnimations().forEach((a) => a.finish())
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

  const go = (d) => {
    const p = pages[cur + d]
    if (p) location.hash = p.id === 'cover' ? 'contents' : p.id
  }

  function setView(v) {
    root.classList.toggle('flip', v === 'flip')
    history.scrollRestoration = v === 'flip' ? 'manual' : 'auto'
    document.querySelectorAll('.view').forEach((b) => (b.textContent = v === 'flip' ? (b.classList.contains('wide') ? 'One long page' : 'Read it as one long page') : 'Flip through it instead'))
    label()
  }

  document.querySelectorAll('.view').forEach((b) =>
    b.addEventListener('click', () => {
      const v = flip() ? 'scroll' : 'flip'
      try {
        localStorage.setItem('zine-view', v)
      } catch {}
      if (v === 'flip') cur = pages.reduce((k, p, i) => (p.getBoundingClientRect().top < innerHeight / 2 ? i : k), 0)
      const at = pages[cur]
      history.replaceState(null, '', `${location.pathname}#${at.id}`)
      setView(v)
      pages.forEach((p) => p.classList.toggle('on', p === at))
      at.scrollIntoView({ behavior: 'instant' })
      bar()
    }),
  )
  $('prev').addEventListener('click', () => go(-1))
  $('next').addEventListener('click', () => go(1))
  addEventListener('hashchange', () => show())
  addEventListener('scroll', bar, { passive: true })
  addEventListener('keydown', (e) => {
    if (!flip() || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
    if (e.key === 'ArrowRight') go(1)
    if (e.key === 'ArrowLeft') go(-1)
  })
  let t0 = null
  addEventListener('touchstart', (e) => {
    const t = e.touches[0]
    // The screen edges belong to the phone's own back gesture.
    t0 = flip() && e.touches.length === 1 && t.clientX > 28 && t.clientX < innerWidth - 28 ? t : null
  }, { passive: true })
  addEventListener('touchend', (e) => {
    if (!t0) return
    const t = e.changedTouches[0]
    const dx = t.clientX - t0.clientX
    if (Math.abs(dx) > 70 && Math.abs(t.clientY - t0.clientY) < 45) go(dx < 0 ? 1 : -1)
    t0 = null
  }, { passive: true })

  pages.forEach((p) => p.setAttribute('tabindex', '-1'))
  setView(flip() ? 'flip' : 'scroll')
  show(true)
  bar()
})()
