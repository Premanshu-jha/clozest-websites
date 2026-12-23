/*
 * The salon's ready-made card on the web page: the same drawings, words, letters and photo toning as the apps
 * (./cards), put into the page without a framework. Until it has drawn, and without JavaScript, the page shows the
 * plain photo that is already in the HTML.
 */
import { design } from './cards/designs'
import { loadCardFonts } from './cards/fonts'
import { canvasMeasure, layout, type Laid } from './cards/layout'
import { fill, forDesign, loadPhoto, photoFor, type CardPhoto } from './cards/photo'
import { cardLine, designName, drawnDesign, WITH_PHOTO } from './cards/rules'
import { TINTS, type Spot } from './cards/designs'
import type { CardInput, DrawnName } from './cards/types'
import { CARD_WORDS } from './cards/words'
import { textZoom } from './cards/zoom'
import { esc, toText } from './svg-jsx'

const spoken = (parts: string[]) => parts.filter(Boolean).map((x) => x.replace(/[.।]+$/, '')).reduce((a, b) => (a ? `${a}${/[?!]$/.test(a) ? '' : '.'} ${b}` : b), '')

function picture(spot: Spot, photo: CardPhoto, name: DrawnName) {
  const drawn = photoFor(photo, TINTS[name])
  const href = drawn instanceof HTMLCanvasElement ? drawn.toDataURL('image/jpeg', 0.9) : photo.url
  const clip = spot.clip.kind === 'path' ? `<path d="${spot.clip.d}"/>` : `<rect x="${spot.x}" y="${spot.y}" width="${spot.w}" height="${spot.h}" rx="${spot.clip.r}"/>`
  const at = fill(spot, photo.width, photo.height)
  return `<g${spot.dy ? ` transform="translate(0 ${spot.dy})"` : ''}><clipPath id="cardp">${clip}</clipPath><image href="${esc(href)}" x="${at.x}" y="${at.y}" width="${at.width}" height="${at.height}" preserveAspectRatio="none" clip-path="url(#cardp)"/></g>`
}

function words(laid: Laid, zoom: number) {
  const line = (text: string, x: number, y: number, colour: string) =>
    `<text x="${x}" y="${y}" fill="${esc(colour)}" text-anchor="${laid.anchor}" font-family="${esc(laid.font.family)}" font-weight="${laid.font.weight}" font-style="${laid.font.italic ? 'italic' : 'normal'}" font-size="${laid.font.size / zoom}" letter-spacing="${laid.spacing / zoom}">${esc(text)}</text>`
  const shadow = laid.shadow
  return (shadow ? laid.lines.map((l) => line(l.text, l.x, l.y + shadow.dy, shadow.color)).join('') : '') + laid.lines.map((l) => line(l.text, l.x, l.y, laid.color)).join('')
}

async function draw(box: HTMLElement, card: CardInput) {
  const wanted = designName(card.design)
  // His own picture is the plain picture already there, whole
  if (wanted === 'own') return
  const read = WITH_PHOTO.has(wanted) && card.photo ? await loadPhoto(card.photo) : null
  const photo = forDesign(read, wanted)
  const name = drawnDesign(card, photo !== null) as DrawnName
  const line = cardLine(card, name)
  const happy = name === 'marigold' || name === 'vanity' || name === 'poles' || name === 'gold' ? CARD_WORDS[card.lang].happy : ''
  const d = design(name, { salon: card.salon, area: card.area, words: line, happy }, 'card')
  await loadCardFonts(d.boxes)
  const zoom = textZoom()
  const text = d.boxes.map((b) => { const laid = layout(b, canvasMeasure); return laid ? words(laid, zoom) : '' }).join('')
  box.innerHTML =
    `<svg viewBox="0 0 400 500" role="img" aria-label="${esc(spoken([happy, line, card.salon]))}" data-card="${name}">` +
    (d.defs ? `<defs>${toText(d.defs)}</defs>` : '') + toText(d.under) + (d.photo && photo ? picture(d.photo, photo, name) : '') + toText(d.over) + text + '</svg>'
  // The band is about the photo: a drawn card standing in for it carries none
  if (!photo) document.getElementById('ai')?.remove()
}

const box = document.getElementById('card')
const data = document.getElementById('card-data')
if (box && data) void draw(box, JSON.parse(data.textContent!)).catch(() => {})
