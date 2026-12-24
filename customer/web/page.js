// The salon page works without this file. It keeps the language choice for the rest of the site, puts a "Try again"
// where the card's picture didn't load, opens services and days in place, and makes the photos and the language list
// behave as people expect.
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
  if (box.dataset.pic === 'small') box.remove()
  else box.replaceChildren(note.content.cloneNode(true))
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
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const bar = document.querySelector('.bar')
  const firstBar = !new URLSearchParams(location.search).has('service') && bar?.innerHTML
  const said = document.getElementById('said')
  const kept = new Map()
  let turn = 0 // the last tap wins
  let soon
  let here = location.pathname + location.search
  let restHeight = 130

  // An answer is used again for 60 seconds; one without free times is asked for again
  const page = (url) => {
    // The same address with its parts in another order is the same answer
    const u = new URL(url, location.href)
    u.searchParams.sort()
    const key = u.pathname + u.search
    const hit = kept.get(key)
    if (hit && Date.now() - hit.at < 60_000) return hit.got
    const got = fetch(url, { signal: AbortSignal.timeout?.(10_000) }).then(async (r) => {
      if (!r.ok && r.status !== 404) throw new Error(String(r.status))
      return new DOMParser().parseFromString(await r.text(), 'text/html')
    })
    kept.set(key, { at: Date.now(), got })
    got.then((d) => d.querySelector('.when .days') || kept.delete(key), () => kept.delete(key))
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
    const a = el.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 220, easing: 'ease-out', fill: to ? 'none' : 'forwards' })
    return a.finished.catch(() => {})
  }
  // The tapped row stays under the finger while a box above it closes
  const hold = (row) => {
    const top = row.getBoundingClientRect().top
    const end = performance.now() + 300
    let moved = false
    for (const type of ['touchstart', 'wheel']) addEventListener(type, () => (moved = true), { once: true, passive: true })
    const step = () => {
      const off = row.getBoundingClientRect().top - top
      if (Math.abs(off) >= 1) scrollBy(0, off)
      if (!moved && performance.now() < end) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  const words = (row, open) => {
    row.setAttribute('aria-expanded', String(open))
    const vh = row.querySelector('.vh')
    if (vh) vh.textContent = `. ${open ? services.dataset.hide : services.dataset.see}`
  }
  const close = (li) => {
    li.classList.remove('open')
    words(li.querySelector('a.row'), false)
    const fold = li.querySelector('.fold:not(.closing)')
    if (!fold) return
    fold.classList.add('closing')
    fold.inert = true
    glide(fold, height(fold), 0).then(() => fold.remove())
  }
  // Quiet shapes of what is coming: the two weeks, then the times
  const waiting = () => {
    const box = make('div', 'when')
    const days = make('ul', 'days')
    for (let i = 0; i < 14; i++) days.append(make('li', 'day ph'))
    const rest = make('div', 'wait ph')
    rest.style.height = `${restHeight}px`
    box.append(days, rest)
    box.setAttribute('aria-hidden', 'true')
    return box
  }
  const rest = (box) => [...box.children].filter((n) => !n.matches('.days, .key'))
  const tell = (box) => {
    said.textContent = [...box.querySelectorAll('.warn, .date, .offer, .some, .times li, .next')].map((n) => n.textContent).join(', ')
  }
  const fill = (li, doc) => {
    const fresh = doc.getElementById(li.id)?.querySelector('.when')
    // Gone, paused, or the general page: show that page itself
    if (!fresh) return location.reload()
    const fold = li.querySelector('.fold:not(.closing)')
    const from = height(fold)
    const got = document.importNode(fresh, true)
    for (const n of got.querySelectorAll('[role=status]')) n.removeAttribute('role')
    let box = fold.firstElementChild
    const days = box.querySelector('.days')
    const next = got.querySelector('.days')
    if (days?.querySelector('a') && next && days.children.length === next.children.length) {
      // The same cells stay, so the chosen day fades over and focus stays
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
      for (const n of [...box.children]) if (n !== days) n.remove()
      const key = got.querySelector('.key')
      const more = rest(got)
      for (const n of more) n.classList.add('in')
      box.append(...(key ? [key] : []), ...more)
    } else {
      got.classList.add('in')
      fold.replaceChildren(got)
      box = got
    }
    fold.removeAttribute('aria-busy')
    glide(fold, from, fold.scrollHeight)
    const tail = rest(box)
    if (tail.length) restHeight = tail.at(-1).offsetTop + tail.at(-1).offsetHeight - tail[0].offsetTop
    tell(box)
    const newBar = doc.querySelector('.bar')
    if (bar && newBar && bar.innerHTML !== newBar.innerHTML) bar.innerHTML = newBar.innerHTML
  }
  // "The times didn't load. Try again", where the times were
  const fail = (li, url) => {
    const fold = li.querySelector('.fold:not(.closing)')
    const from = height(fold)
    const note = oops.content.firstElementChild.cloneNode(true)
    note.querySelector('a').href = url
    const box = fold.firstElementChild
    if (box.querySelector('.days a')) {
      for (const n of rest(box)) n.remove()
      box.append(...note.children)
    } else fold.replaceChildren(note)
    fold.removeAttribute('aria-busy')
    glide(fold, from, fold.scrollHeight)
    tell(fold)
  }
  const load = (li, url) => {
    const my = ++turn
    li.querySelector('.fold:not(.closing)').setAttribute('aria-busy', 'true')
    said.textContent = ''
    page(url).then((doc) => my === turn && fill(li, doc), () => my === turn && fail(li, url))
  }
  const openBox = (li, box) => {
    const fold = make('div', 'fold')
    fold.append(box)
    li.append(fold)
    return fold
  }

  const tapRow = (row) => {
    const li = row.parentElement
    const was = li.classList.contains('open')
    clearTimeout(soon)
    hold(row)
    for (const other of services.querySelectorAll('li.open')) close(other)
    if (was) {
      turn++
      goes(address(null))
      if (firstBar) bar.innerHTML = firstBar
      return
    }
    for (const old of li.querySelectorAll('.fold')) old.remove()
    li.classList.add('open')
    words(row, true)
    const url = address(li.id.slice(2))
    const fold = openBox(li, waiting())
    glide(fold, 0, fold.scrollHeight)
    goes(url)
    load(li, url)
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
    hold(li.querySelector('a.row'))
    // A line under the name about the link's own day would now be about another one
    document.querySelector('.dayline')?.remove()
    goes(url)
    const fold = box.closest('.fold')
    if (cells.length) {
      const old = rest(box)
      const wait = make('div', 'wait ph')
      wait.style.height = `${old.length ? old.at(-1).offsetTop + old.at(-1).offsetHeight - old[0].offsetTop : restHeight}px`
      for (const n of old) n.remove()
      box.append(wait)
    } else fold.replaceChildren(waiting())
    load(li, url)
  }

  // What the server sent open is closed and changed in the same way
  for (const box of services.querySelectorAll('li.open > .when')) openBox(box.parentElement, box)
  services.addEventListener('click', (e) => {
    const a = e.target.closest('a')
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    if (a.matches('a.row')) tapRow(a)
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
for (const a of document.querySelectorAll('.gal a, .inside a')) a.addEventListener('click', () => (opened = true))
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

// Arrows on the top photos, for a mouse (shown on wide screens)
const gal = document.querySelector('.gal')
if (gal && gal.children.length > 1) {
  for (const [cls, label, sign, step] of [['back', gal.dataset.prev, '‹', -1], ['on', gal.dataset.next, '›', 1]]) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = `turn ${cls}`
    b.setAttribute('aria-label', label)
    b.textContent = sign
    b.addEventListener('click', () => {
      const n = gal.children.length
      const at = Math.round(gal.scrollLeft / gal.clientWidth)
      gal.scrollTo({ left: ((at + step + n) % n) * gal.clientWidth, behavior: 'smooth' })
    })
    gal.parentElement.append(b)
  }
}
