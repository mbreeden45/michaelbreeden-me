// demo-hr: live comments, suggested edits and admin controls for the hidden demo handbook page.
// Everything is rendered with textContent (never innerHTML), so comment text cannot inject markup.
;(() => {
  const KEY = 'kbAdmin'
  const store = {
    get: () => {
      try {
        return localStorage.getItem(KEY) || ''
      } catch {
        return ''
      }
    },
    set: (v) => {
      try {
        if (v) localStorage.setItem(KEY, v)
        else localStorage.removeItem(KEY)
      } catch {
        /* private mode: admin key lasts for this page view only */
      }
    },
  }
  let adminKey = ''
  const m = location.hash.match(/^#admin=([A-Za-z0-9_-]{16,})$/)
  if (m) {
    adminKey = m[1]
    store.set(adminKey)
    history.replaceState(null, '', location.pathname)
  } else adminKey = store.get()
  let isAdmin = false
  let state = null
  const drafts = {} // keep typed text across re-renders

  const el = (tag, cls, text) => {
    const e = document.createElement(tag)
    if (cls) e.className = cls
    if (text != null) e.textContent = text
    return e
  }
  // Same rules as renderHrBody() in src/entry-server.tsx.
  const renderBody = (lines) => {
    const out = []
    let list = []
    let rows = []
    const flush = () => {
      if (list.length) {
        const ul = el('ul')
        for (const l of list) ul.append(el('li', '', l))
        out.push(ul)
      }
      if (rows.length) {
        const wrap = el('div', 'tw')
        const t = el('table')
        const [head, ...rest] = rows
        const thead = el('thead')
        const hr = el('tr')
        for (const c of head) hr.append(el('th', '', c))
        thead.append(hr)
        const tb = el('tbody')
        for (const r of rest) {
          const tr = el('tr')
          for (const c of r) tr.append(el('td', '', c))
          tb.append(tr)
        }
        t.append(thead, tb)
        wrap.append(t)
        out.push(wrap)
      }
      list = []
      rows = []
    }
    for (const raw of lines) {
      const line = raw.trim()
      if (!line || /^Policy ID:/i.test(line)) continue
      if (line.startsWith('|')) {
        if (list.length) flush()
        if (/^\|[\s:|-]+\|?$/.test(line)) continue
        rows.push(line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()))
        continue
      }
      const h = line.match(/^(#{2,3})\s+(.*)$/)
      if (h) {
        flush()
        out.push(el(h[1] === '##' ? 'h3' : 'h4', '', h[2]))
        continue
      }
      if (rows.length) flush()
      list.push(line.replace(/^[-*]\s+/, ''))
    }
    flush()
    return out
  }
  const day = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  const person = (p) => {
    if (p && p.profile && /^https:\/\/app\.slack\.com\/team\/[A-Z0-9]+$/.test(p.profile)) {
      const a = el('a', '', p.name)
      a.href = p.profile
      a.target = '_blank'
      a.rel = 'noopener'
      return a
    }
    return el('strong', '', (p && p.name) || 'Someone in Slack')
  }
  const post = async (body) => {
    const res = await fetch('/api/kb', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(adminKey ? { 'X-KB-Admin': adminKey } : {}) },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'Something went wrong.')
    return data
  }
  const load = async () => {
    try {
      state = await (await fetch('/api/kb', { cache: 'no-store' })).json()
    } catch {
      state = null
    }
    render()
  }

  function adminBar() {
    document.querySelector('.admin')?.remove()
    if (!isAdmin) return
    const bar = el('div', 'admin')
    bar.append(el('span', '', 'Admin mode: you can delete comments and review suggested edits.'))
    const out = el('button', '', 'Leave admin mode')
    out.onclick = () => {
      store.set('')
      adminKey = ''
      isAdmin = false
      render()
    }
    bar.append(out)
    document.body.prepend(bar)
  }

  function render() {
    adminBar()
    if (!state || !state.configured) return
    for (const sec of document.querySelectorAll('section[data-doc]')) {
      const id = sec.dataset.doc
      const slug = sec.id
      const live = sec.querySelector('.live')
      live.textContent = ''

      const o = state.overrides.find((x) => x.doc_id === id)
      if (o) {
        const sum = o.description || o.content.replace(/\n+/g, ' ')
        sec.querySelector('.desc strong').textContent = sum.length > 300 ? sum.slice(0, 299) + '…' : sum
        const body = sec.querySelector('.body')
        body.textContent = ''
        body.append(...renderBody(o.content.split('\n')))
        const meta = el('p', 'meta')
        meta.append('Updated ' + day(o.updated_at) + ' · approved by ', person(o.updated_by))
        live.append(meta)
      }

      // Suggested edits: a short note for everyone, full text and buttons for admins.
      const pend = state.suggestions.filter((x) => x.doc_id === id && x.status === 'pending')
      if (pend.length && !isAdmin) {
        const p = el('p', 'pend', pend.length + ' suggested edit' + (pend.length > 1 ? 's' : '') + ' awaiting review: ')
        pend.forEach((x, i) => {
          if (i) p.append(', ')
          p.append('#' + x.id + ' by ', person(x.author))
        })
        live.append(p)
      }
      if (pend.length && isAdmin) {
        live.append(el('h3', '', 'Suggested edits (' + pend.length + ')'))
        for (const x of pend) {
          const box = el('div', 'sug')
          const head = el('div', 'meta')
          head.append('#' + x.id + ' by ', person(x.author), ' · ' + day(x.created_at))
          box.append(head)
          if (x.reason) box.append(el('div', '', 'Reason: ' + x.reason))
          box.append(el('pre', '', x.proposed_content))
          const err = el('div', 'err')
          const row = el('div', 'row')
          for (const [label, decision, cls] of [
            ['Approve', 'approve', 'btn'],
            ['Reject', 'reject', 'btn alt'],
          ]) {
            const b = el('button', cls, label)
            b.type = 'button'
            b.onclick = async () => {
              b.disabled = true
              try {
                await post({ action: 'review', id: x.id, decision })
                await load()
              } catch (e) {
                err.textContent = e.message
                b.disabled = false
              }
            }
            row.append(b, ' ')
          }
          box.append(row, err)
          live.append(box)
        }
      }

      const cs = state.comments.filter((x) => x.doc_id === id)
      live.append(el('h3', '', cs.length ? 'Comments (' + cs.length + ')' : 'Comments'))
      for (const c of cs) {
        const d = el('div', 'c')
        const h = el('div', 'meta')
        h.append(person(c.author), ' · ' + day(c.created_at) + (c.via === 'web' ? ' · on the web' : ' · from Slack'))
        d.append(h, el('div', '', c.body))
        if (isAdmin) {
          const del = el('button', 'del', 'Delete')
          del.type = 'button'
          del.setAttribute('aria-label', 'Delete comment by ' + c.author.name)
          del.onclick = async () => {
            if (!confirm('Delete this comment?')) return
            del.disabled = true
            try {
              await post({ action: 'delete_comment', id: c.id })
              await load()
            } catch (e) {
              alert(e.message)
              del.disabled = false
            }
          }
          d.append(del)
        }
        live.append(d)
      }

      // Comment form.
      const f = el('form', 'cf')
      const name = el('input')
      name.placeholder = isAdmin ? 'Your name (optional)' : 'Your name'
      name.maxLength = 80
      name.autocomplete = 'name'
      name.value = drafts['name'] || ''
      name.oninput = () => (drafts['name'] = name.value)
      const ta = el('textarea')
      ta.placeholder = 'Add a comment'
      ta.maxLength = 1000
      ta.required = true
      ta.value = drafts[slug] || ''
      ta.oninput = () => (drafts[slug] = ta.value)
      ta.setAttribute('aria-label', 'Comment on ' + sec.querySelector('h2').textContent)
      const send = el('button', '', 'Post comment')
      const err = el('div', 'err')
      const row = el('div', 'row')
      row.append(name, send)
      f.append(ta, row, err)
      f.onsubmit = async (e) => {
        e.preventDefault()
        if (!ta.value.trim()) return
        send.disabled = true
        err.textContent = ''
        try {
          await post({ action: 'comment', doc_id: id, body: ta.value, name: name.value })
          drafts[slug] = ''
          await load()
        } catch (ex) {
          err.textContent = ex.message
          send.disabled = false
        }
      }
      live.append(f)
    }
  }

  ;(async () => {
    if (adminKey) {
      try {
        isAdmin = (await post({ action: 'whoami' })).admin === true
      } catch {
        isAdmin = false
      }
      if (!isAdmin) store.set('')
    }
    await load()
    if (location.hash) document.querySelector(location.hash)?.scrollIntoView()
  })()
})()
