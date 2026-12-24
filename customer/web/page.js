// The salon page works without this file. It keeps the language choice for the rest of the site, puts a "Try again"
// where the card's picture didn't load, keeps taps on services and days out of the history, and makes the photos and the
// language list behave as people expect.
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
// One Back then leaves the page, however many services or days were looked at. The tapped one is marked at once
for (const a of document.querySelectorAll('a[data-r]:not(.shutview)')) {
  a.addEventListener('click', (e) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    if (!a.closest('.view')) (a.matches('.row') ? a.closest('li') : a).classList.add('going')
    location.replace(a.href)
  })
}
addEventListener('pageshow', () => document.querySelectorAll('.going').forEach((n) => n.classList.remove('going')))

// A link to one service opens at it
if (!location.hash && new URLSearchParams(location.search).has('service')) document.querySelector('li.open')?.scrollIntoView()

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
