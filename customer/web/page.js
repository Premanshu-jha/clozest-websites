// The salon page works without this file. It keeps the language choice for the rest of the site, and puts a
// "Try again" where a picture didn't load.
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
