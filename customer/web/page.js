// The salon page works without this file. It keeps the language choice for the rest of the site, puts a "Try again"
// where the card's picture didn't load, opens services and days in place and keeps the open times fresh, and makes the
// photos, sharing and the language list behave as people expect.
const still = matchMedia('(prefers-reduced-motion: reduce)')
const wide = matchMedia('(min-width: 900px)')
for (const a of document.querySelectorAll('[data-setlang]')) {
  a.addEventListener('click', () => {
    try {
      localStorage.setItem('clozest.lang', a.dataset.setlang)
    } catch {}
  })
}
const failed = (img) => {
  const note = document.getElementById('failed')
  const box = img.closest('[data-pic]')
  if (!box || !note) return
  if (box.dataset.pic !== 'small') return box.replaceChildren(note.content.cloneNode(true))
  const hero = box.closest('.hero')
  const part = box.closest('.inside')
  box.remove()
  // The top picture didn't load: plain blue, with the name on it as before
  hero?.classList.add('plain')
  if (part && !part.querySelector('li')) {
    part.remove()
    document.querySelector('.toinside')?.remove()
  }
}
for (const img of document.querySelectorAll('[data-pic] img')) {
  if (img.complete && img.naturalWidth === 0) failed(img)
  else img.addEventListener('error', () => failed(img))
}
// The arrows inside a photo: no history of their own
for (const a of document.querySelectorAll('.view a[data-r]:not(.shutview)')) {
  a.addEventListener('click', (e) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    location.replace(a.href)
  })
}

// Services and days open in place. The box comes from the same page the link would load, so the server alone decides
// what it says. Without this the links load the page as before.
const services = document.getElementById('services')
const oops = document.getElementById('oops')
if (services && oops) inPlace()

function inPlace() {
  const bar = document.querySelector('.bar')
  const firstBar = !new URLSearchParams(location.search).has('service') && bar?.innerHTML
  const said = document.getElementById('said')
  const words = services.dataset
  const kept = new Map()
  let turn = 0 // the last tap wins
  let soon
  let here = location.pathname + location.search

  // Time that only goes forward, whatever the phone's clock is set to
  const clock = () => performance.now()

  // Of an answer only the open service's box and the bar are kept: not the whole page, and only the last few. It is used
  // again for 60 seconds; one without free times is asked for again
  const page = (url, fresh) => {
    // The same address with its parts in another order is the same answer
    const u = new URL(url, location.href)
    u.searchParams.sort()
    const key = u.pathname + u.search
    for (const [k, v] of kept) if (clock() - v.at >= 60_000) kept.delete(k)
    const hit = kept.get(key)
    if (!fresh && hit) return hit.got
    const got = fetch(url, { signal: AbortSignal.timeout?.(10_000) }).then(async (r) => {
      if (!r.ok && r.status !== 404) throw new Error(String(r.status))
      const doc = new DOMParser().parseFromString(await r.text(), 'text/html')
      const box = doc.getElementById(`s-${u.searchParams.get('service')}`)?.querySelector('.when')
      return { box: box ? document.importNode(box, true) : null, bar: doc.querySelector('.bar')?.innerHTML }
    })
    kept.delete(key)
    kept.set(key, { at: clock(), got })
    if (kept.size > 6) kept.delete(kept.keys().next().value)
    got.then((a) => a.box?.querySelector('.days') || kept.delete(key), () => kept.delete(key))
    return got
  }

  const address = (service) => {
    const u = new URL(location.href)
    u.searchParams.set('lang', document.documentElement.lang)
    if (service) u.searchParams.set('service', service)
    else u.searchParams.delete('service')
    return u.pathname + u.search
  }
  // The address stays right for sharing and for another language; one Back still leaves the page
  const goes = (url) => {
    here = url
    history.replaceState(null, '', url)
    const open = services.querySelector('li.open')
    for (const a of document.querySelectorAll('[data-setlang]')) {
      const u = new URL(url, location.href)
      u.searchParams.set('lang', a.dataset.setlang)
      a.href = u.pathname + u.search + (open ? `#${open.id}` : '')
    }
  }
  addEventListener('popstate', () => history.replaceState(null, '', here + location.hash))

  const make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls })
  const height = (el) => el.getBoundingClientRect().height
  const glide = (el, from, to) => {
    for (const a of el.getAnimations?.() ?? []) a.cancel()
    if (!el.animate || still.matches || Math.abs(from - to) < 1) return Promise.resolve()
    const a = el.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: to ? 280 : 200, easing: 'cubic-bezier(.2,.8,.2,1)', fill: to ? 'none' : 'forwards' })
    return a.finished.catch(() => {})
  }

  // Scrolling is the person's: once they do it after a tap, the page no longer moves itself
  let moved = false
  let touched = 0
  const busy = () => (touched = performance.now())
  for (const type of ['touchstart', 'touchmove', 'wheel']) addEventListener(type, () => ((moved = true), busy()), { passive: true })
  for (const type of ['scroll', 'pointerdown']) addEventListener(type, busy, { passive: true })
  addEventListener('keydown', (e) => {
    busy()
    if (/^(Arrow|Page|Home|End| )/.test(e.key)) moved = true
  })
  // The tapped row stays under the finger while a box above it closes, or goes smoothly to `to` from the top
  let following = 0
  let holding // the row being held, and where it is meant to be on screen right now
  const place = (row, to) => {
    const my = ++following
    // Taken over from a hold of the same row: its place, not wherever the row is between two frames
    const from = holding?.row === row ? holding.at : row.getBoundingClientRect().top
    holding = { row, at: from }
    const start = performance.now()
    const step = () => {
      if (my !== following) return
      if (moved) return (holding = null)
      const k = still.matches ? 1 : Math.min(1, (performance.now() - start) / 280)
      holding.at = from + ((to ?? from) - from) * (1 - (1 - k) ** 3)
      const off = row.getBoundingClientRect().top - holding.at
      if (Math.abs(off) >= 1) scrollBy(0, off)
      if (performance.now() - start < 320) requestAnimationFrame(step)
      else holding = null
    }
    requestAnimationFrame(step)
  }
  // Where the row should go: to the top, if its box would end below what can be seen above the bar
  const aim = (row, top, box) => {
    const margin = wide.matches ? 24 : 12
    const floor = innerHeight - (bar && getComputedStyle(bar).display !== 'none' ? height(bar) : 0)
    return top > margin + 1 && top + height(row) + box > floor ? margin : null
  }
  const reveal = (li) => {
    const row = li.querySelector('a.row')
    const fold = li.querySelector('.fold:not(.closing)')
    const to = fold && aim(row, row.getBoundingClientRect().top, fold.scrollHeight)
    if (to != null && !moved) place(row, to)
  }

  const label = (row, open) => {
    row.setAttribute('aria-expanded', String(open))
    const vh = row.querySelector('.vh')
    if (vh) vh.textContent = `. ${open ? words.hide : words.see}`
  }
  const close = (li) => {
    li.classList.remove('open')
    label(li.querySelector('a.row'), false)
    const fold = li.querySelector('.fold:not(.closing)')
    if (!fold) return
    fold.classList.add('closing')
    fold.inert = true
    glide(fold, height(fold), 0).then(() => fold.remove())
  }
  // Quiet shapes of what is coming: the two weeks, then three rows of times
  const shapes = () => {
    const box = make('div', 'shapes')
    for (let i = 0; i < 12; i++) box.append(make('span', 'ph'))
    box.setAttribute('aria-hidden', 'true')
    return box
  }
  const waiting = () => {
    const box = make('div', 'when')
    const days = make('ul', 'days')
    for (let i = 0; i < 14; i++) days.append(make('li', 'day ph'))
    days.setAttribute('aria-hidden', 'true')
    box.append(days, shapes())
    return box
  }
  const rest = (box) => [...box.children].filter((n) => !n.matches('.days'))
  const tell = (box) => {
    said.textContent = [...box.querySelectorAll('.warn, .date, .offer, .some, .times li, .next')].map((n) => n.textContent).join(', ')
  }
  // Said only where this script runs: without it the times don't change by themselves
  const promise = (box) => {
    const note = box?.querySelector('p.hint')
    if (!note || !box.querySelector('.times') || box.querySelector('.fresh')) return
    const line = make('p', 'fresh')
    line.textContent = words.minutely
    note.after(line)
  }
  // The same cells stay, so the chosen day fades over and focus stays
  const sameDays = (days, next) => {
    if (!days?.querySelector('a') || !next || days.children.length !== next.children.length) return false
    ;[...next.children].forEach((cell, i) => {
      const old = days.children[i].firstElementChild
      const now = cell.firstElementChild
      if (old.tagName !== now.tagName) return days.children[i].replaceChildren(document.importNode(now, true))
      for (const name of ['class', 'href', 'aria-current']) {
        if (now.hasAttribute(name)) old.setAttribute(name, now.getAttribute(name))
        else old.removeAttribute(name)
      }
      old.innerHTML = now.innerHTML
    })
    return true
  }
  const newBar = (answer) => {
    if (bar && answer.bar !== undefined && bar.innerHTML !== answer.bar) bar.innerHTML = answer.bar
  }
  const boxIn = (answer) => {
    if (!answer.box) return null
    const got = answer.box.cloneNode(true)
    for (const n of got.querySelectorAll('[role=status]')) n.removeAttribute('role')
    return got
  }

  /* ---- the open times, asked for again while somebody can see them ---- */
  // A minute and a bit, never the same bit: people who arrived together don't keep asking together
  const soonest = () => clock() + 60_000 + Math.random() * 20_000
  let answered = clock()
  let answeredAt = Date.now()
  let due = soonest()
  let asking = false
  let fails = 0
  let saidAt = -Infinity
  let acted = clock() // when somebody last did anything here
  let idle = false
  // Current again: the plain line comes back where "may be old" stood
  const plainLine = () => {
    for (const n of services.querySelectorAll('.fresh')) n.textContent = words.minutely
  }
  const current = () => {
    plainLine()
    for (const n of services.querySelectorAll('.times.old')) n.classList.remove('old')
  }
  const fresh = () => {
    answered = clock()
    answeredAt = Date.now()
    due = soonest()
    fails = 0
    idle = false
    current()
  }
  // Ten minutes with no touch, scroll, key or mouse: nobody may be looking, so stop asking, and say so
  const rest10 = () => {
    const box = services.querySelector('li.open .fold:not(.closing):not([aria-busy]) > .when')
    const line = box?.querySelector('.fresh')
    if (!line) return
    idle = true
    const again = make('button', 'old')
    again.type = 'button'
    again.textContent = words.old
    line.replaceChildren(again)
  }
  // Anybody back: ask at once. Until the answer the times stay, faint
  const act = () => {
    acted = clock()
    if (!idle) return
    idle = false
    for (const n of services.querySelectorAll('li.open .times')) n.classList.add('old')
    plainLine()
    fails = 1
    due = 0
    refresh(true)
  }
  for (const type of ['touchstart', 'touchmove', 'wheel', 'scroll', 'pointerdown', 'pointermove', 'keydown']) addEventListener(type, act, { passive: true })
  const partOf = (t) => (t < '12:00' ? 0 : t < '17:00' ? 1 : 2)
  // All the day's times are shown: a taken one stays where it was, crossed out; a new one fades in at its place
  const merge = (box, got) => {
    const have = new Map([...box.querySelectorAll('.times li')].map((n) => [n.dataset.t, n]))
    const want = [...got.querySelectorAll('.times li')]
    const added = want.filter((n) => !have.has(n.dataset.t))
    // A new time in a part of the day that had none: the whole list is put in instead
    if (added.some((n) => ![...have.keys()].some((t) => partOf(t) === partOf(n.dataset.t)))) return false
    let gone = 0
    const next = new Set(want.map((n) => n.dataset.t))
    for (const [t, n] of have) {
      const taken = !next.has(t)
      if (taken && !n.classList.contains('taken')) gone++
      n.classList.toggle('taken', taken)
      if (taken) n.setAttribute('aria-hidden', 'true')
      else n.removeAttribute('aria-hidden')
    }
    for (const n of want) {
      const old = have.get(n.dataset.t)
      if (old) {
        if (old.innerHTML !== n.innerHTML) old.innerHTML = n.innerHTML
        continue
      }
      n.classList.add('new')
      const near = [...box.querySelectorAll('.times li')].filter((x) => partOf(x.dataset.t) === partOf(n.dataset.t))
      const after = near.find((x) => x.dataset.t > n.dataset.t)
      if (after) after.before(n)
      else near.at(-1).after(n)
    }
    if (gone && clock() - saidAt >= 60_000) {
      saidAt = clock()
      said.textContent = gone === 1 ? words.gone1 : words.gone.replace('{n}', gone)
    }
    return true
  }
  const update = (li, answer) => {
    const got = boxIn(answer)
    if (!got) return location.reload()
    const box = li.querySelector('.fold:not(.closing) > .when')
    for (const n of box.querySelectorAll('.check')) n.remove()
    newBar(answer)
    if (!sameDays(box.querySelector('.days'), got.querySelector('.days'))) return
    const text = (of, q) => [...of.querySelectorAll(q)].map((n) => n.textContent).join('|')
    const all = (of) => of.querySelector('.times') && !of.querySelector('.some')
    if (all(box) && all(got) && text(box, '.date') === text(got, '.date') && merge(box, got)) return
    // Some of the free times, or nothing left: the old lines fade into the new ones
    const what = '.warn, .date, .offer, .some, .times li, .next'
    if (text(box, what) === text(got, what)) return
    const fold = box.parentElement
    const from = height(fold)
    for (const n of rest(box)) n.remove()
    for (const n of rest(got)) {
      n.classList.add('new')
      box.append(n)
    }
    promise(box)
    glide(fold, from, fold.scrollHeight)
    said.textContent = words.changed
  }
  // Two tries with no answer: said under the times, which stay
  const unchecked = (li) => {
    const box = li.querySelector('.fold:not(.closing) > .when')
    if (!box || box.querySelector('.check')) return
    const note = make('p', 'warn check')
    note.textContent = words.check
    const again = make('a', 'next check retry')
    again.textContent = words.retry
    again.href = here
    box.append(note, again)
    said.textContent = words.check
  }
  const refresh = (now) => {
    if (idle) return
    if (!now && !document.hidden && clock() - acted >= 600_000) return rest10()
    const li = services.querySelector('li.open')
    const box = li?.querySelector('.fold:not(.closing):not([aria-busy]) > .when')
    const chosen = box?.querySelector('.days a.cur')
    if (!chosen || asking || document.hidden || clock() < due || (!now && clock() - touched < 1000)) return
    // The day on screen is asked for, so that one which fills up says so
    const u = new URL(here, location.href)
    u.searchParams.set('day', new URL(chosen.href).searchParams.get('day'))
    const my = turn
    asking = true
    const failed = () => {
      due = soonest()
      current()
      if (my === turn && ++fails >= 2) unchecked(li)
    }
    page(u.pathname + u.search, true)
      .then((answer) => {
        if (my !== turn) return
        // An answer that says the times didn't load is no answer: what is on screen stays
        if (answer.box && !answer.box.querySelector('.days')) return failed()
        fresh()
        update(li, answer)
      }, failed)
      .finally(() => (asking = false))
  }
  setInterval(() => refresh(), 1000)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return
    // In doubt, ask: a sleeping phone may stop one clock, and the other can be set back
    const since = Date.now() - answeredAt
    if (clock() - answered > 30_000 || since > 30_000 || since < 0) due = 0
    act()
  })

  /* ---- a tap ---- */
  const fill = (li, answer) => {
    const got = boxIn(answer)
    // Gone, paused, or the general page: show that page itself
    if (!got) return location.reload()
    const fold = li.querySelector('.fold:not(.closing)')
    const from = height(fold)
    let box = fold.firstElementChild
    if (box && sameDays(box.querySelector('.days'), got.querySelector('.days'))) {
      for (const n of rest(box)) n.remove()
      const more = rest(got)
      for (const n of more) n.classList.add('in')
      box.append(...more)
    } else {
      got.classList.add('in')
      fold.replaceChildren(got)
      box = got
    }
    fold.removeAttribute('aria-busy')
    promise(box)
    fresh()
    glide(fold, from, fold.scrollHeight)
    tell(box)
    newBar(answer)
    reveal(li)
  }
  // "The times didn't load. Try again", where the times were
  const fail = (li, url) => {
    const fold = li.querySelector('.fold:not(.closing)')
    const from = height(fold)
    const note = oops.content.firstElementChild.cloneNode(true)
    note.querySelector('a').href = url
    const box = fold.firstElementChild
    if (box?.querySelector('.days a')) {
      for (const n of rest(box)) n.remove()
      box.append(...note.children)
    } else fold.replaceChildren(note)
    fold.removeAttribute('aria-busy')
    glide(fold, from, fold.scrollHeight)
    tell(fold)
    reveal(li)
  }
  // `wait` shows that something is coming, but only if the answer is not there after `ms`
  let pending
  const load = (li, url, ms, wait) => {
    const my = ++turn
    li.querySelector('.fold:not(.closing)').setAttribute('aria-busy', 'true')
    said.textContent = ''
    clearTimeout(pending)
    pending = setTimeout(() => my === turn && wait(), ms)
    const done = (then) => {
      if (my !== turn) return
      clearTimeout(pending)
      then()
    }
    page(url).then((answer) => done(() => fill(li, answer)), () => done(() => fail(li, url)))
  }
  const openBox = (li, box) => {
    const fold = make('div', 'fold')
    if (box) fold.append(box)
    li.append(fold)
    return fold
  }

  let release
  const tapRow = (row) => {
    const li = row.parentElement
    const was = li.classList.contains('open')
    clearTimeout(soon)
    moved = false
    place(row)
    // While one box closes and another opens the list keeps its height, or a short page pulls the row away
    clearTimeout(release)
    services.style.minHeight = was ? '' : `${height(services)}px`
    release = setTimeout(() => (services.style.minHeight = ''), 700)
    for (const other of services.querySelectorAll('li.open')) close(other)
    if (was) {
      turn++
      goes(address(null))
      if (firstBar) bar.innerHTML = firstBar
      return
    }
    for (const old of li.querySelectorAll('.fold')) old.remove()
    li.classList.add('open')
    label(row, true)
    const url = address(li.id.slice(2))
    const fold = openBox(li)
    goes(url)
    load(li, url, 150, () => {
      fold.append(waiting())
      glide(fold, 0, fold.scrollHeight)
      const to = aim(row, row.getBoundingClientRect().top, fold.scrollHeight)
      if (to != null && !moved) place(row, to)
    })
  }
  const tapDay = (a) => {
    const li = a.closest('li.open')
    const box = a.closest('.when')
    const u = new URL(a.href)
    const url = u.pathname + u.search
    const cells = [...box.querySelectorAll('.days a')]
    const day = u.searchParams.get('day')
    const to = a.matches('.day') ? a : cells.find((c) => new URL(c.href).searchParams.get('day') === day)
    if (to) {
      for (const c of cells) {
        c.classList.toggle('cur', c === to)
        c.removeAttribute('aria-current')
      }
      to.setAttribute('aria-current', 'date')
      to.focus({ preventScroll: true })
    }
    moved = false
    place(li.querySelector('a.row'))
    // A line under the name about the link's own day would now be about another one
    document.querySelector('.dayline')?.remove()
    goes(url)
    const fold = box.closest('.fold')
    // The old day's times stay, faint and unread, until the new ones are here
    const old = cells.length ? rest(box) : []
    for (const n of old) {
      n.classList.remove('in', 'new')
      n.classList.add('stale')
      n.setAttribute('aria-hidden', 'true')
      n.inert = true
    }
    load(li, url, 500, () => {
      const from = height(fold)
      if (cells.length) {
        for (const n of old) n.remove()
        box.append(shapes())
      } else fold.replaceChildren(waiting())
      glide(fold, from, fold.scrollHeight)
    })
  }

  // What the server sent open is closed and changed in the same way
  for (const box of services.querySelectorAll('li.open > .when')) {
    openBox(box.parentElement, box)
    promise(box)
  }
  services.addEventListener('click', (e) => {
    const a = e.target.closest('a')
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    if (a.matches('a.row')) tapRow(a)
    else if (a.matches('.retry')) {
      // Try again: at once, and the times stay where they are
      for (const n of a.parentElement.querySelectorAll('.check')) n.remove()
      fails = 1
      due = 0
      refresh(true)
    }
    else if (a.matches('.day, .next')) tapDay(a)
    else return
    e.preventDefault()
  })
  // A finger resting on a row (not one that is scrolling) asks a moment early; nothing else is fetched ahead
  services.addEventListener('touchstart', (e) => {
    const row = e.target.closest('a.row')
    clearTimeout(soon)
    if (row && !row.parentElement.classList.contains('open')) soon = setTimeout(() => page(address(row.parentElement.id.slice(2))), 80)
  }, { passive: true })
  for (const type of ['touchmove', 'touchcancel']) services.addEventListener(type, () => clearTimeout(soon), { passive: true })
}

// A photo opened here is closed by Back too
let opened = false
for (const a of document.querySelectorAll('.topphoto, .inside a')) a.addEventListener('click', () => (opened = true))
for (const a of document.querySelectorAll('.shutview')) {
  a.addEventListener('click', (e) => {
    e.preventDefault()
    if (opened) history.back()
    else location.replace(a.href)
    opened = false
  })
}

const lang = document.querySelector('.lang')
document.addEventListener('click', (e) => {
  if (lang && !lang.contains(e.target)) lang.open = false
})
document.addEventListener('keydown', (e) => {
  const view = document.querySelector('.view:target')
  if (e.key === 'Escape' && lang) lang.open = false
  const key = { Escape: '.shutview', ArrowLeft: '.prev', ArrowRight: '.nxt' }[e.key]
  if (view && key) view.querySelector(key)?.click()
})

// Swipe from one large photo to the next
for (const view of document.querySelectorAll('.view')) {
  let at
  view.addEventListener('touchstart', (e) => (at = e.touches.length === 1 ? e.touches[0] : null), { passive: true })
  view.addEventListener('touchend', (e) => {
    const end = e.changedTouches[0]
    if (!at || !end) return
    const x = end.clientX - at.clientX
    if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(end.clientY - at.clientY)) view.querySelector(x < 0 ? '.nxt' : '.prev')?.click()
    at = null
  }, { passive: true })
}

// The phone's own share sheet where it has one; else the link goes to WhatsApp as it is written
const share = document.querySelector('.share')
if (share && navigator.share) {
  share.addEventListener('click', (e) => {
    e.preventDefault()
    navigator.share({ title: share.dataset.name, url: share.dataset.url }).catch(() => {})
  })
}

// "from" goes above the figure where the service's name needs a second line
const tall = () => {
  for (const i of document.querySelectorAll('.price i')) {
    const price = i.parentElement
    const name = price.parentElement.querySelector('.name')
    price.classList.remove('tall')
    const more = name.querySelector('small')
    price.classList.toggle('tall', name.offsetHeight - (more?.offsetHeight ?? 0) > 30)
  }
}
tall()
document.fonts?.ready.then(tall)
addEventListener('resize', tall)

// On a wide screen the column beside the services stays in view, if all of it fits
const side = document.querySelector('.side')
if (side && window.ResizeObserver) {
  const fit = () => side.classList.toggle('stick', wide.matches && side.offsetHeight < innerHeight - 48 - (document.querySelector('.bar')?.offsetHeight ?? 0))
  new ResizeObserver(fit).observe(side)
  addEventListener('resize', fit)
}
