// The salon page works without this file. It keeps the language choice for the rest of the site, puts a "Try again"
// where the card's picture didn't load, and keeps taps on services, days and photos out of the history.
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
// One Back then leaves the page, however many services, days or photos were looked at
for (const a of document.querySelectorAll('a[data-r]')) {
  a.addEventListener('click', (e) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    // Closing a photo keeps the reader where he was
    const y = a.classList.contains('shutview') ? scrollY : null
    location.replace(a.href)
    if (y !== null) scrollTo(0, y)
  })
}
for (const a of document.querySelectorAll('.gal a, .inside a')) {
  a.addEventListener('click', (e) => {
    e.preventDefault()
    location.replace(a.href)
  })
}
