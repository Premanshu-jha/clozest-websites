// A few lines standing in for React's JSX: the card drawings (cards/designs.tsx, cards/art.tsx) become SVG text.
// Every attribute value and text is escaped here.
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
// SVG attributes that really are camelCase; every other camelCase prop becomes kebab-case
const KEEP = new Set(['viewBox', 'preserveAspectRatio', 'patternUnits', 'gradientUnits', 'patternTransform', 'gradientTransform', 'clipPathUnits', 'textAnchor_'])
const attr = (k) => (k === 'className' ? 'class' : KEEP.has(k) ? k : k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()))
export class Svg {
  constructor(text) {
    this.text = text
  }
}
const child = (c) => (c == null || c === false || c === true ? '' : Array.isArray(c) ? c.map(child).join('') : c instanceof Svg ? c.text : esc(c))
export const Fragment = (props) => new Svg(child(props.children))
export function jsx(type, props) {
  if (typeof type === 'function') return type(props)
  let out = '<' + type
  for (const [k, v] of Object.entries(props)) {
    if (k === 'children' || k === 'key' || v == null || v === false || typeof v === 'object') continue
    out += ` ${attr(k)}="${esc(v)}"`
  }
  return new Svg(`${out}>${child(props.children)}</${type}>`)
}
export const jsxs = jsx
export const createElement = (type, props, ...children) => jsx(type, { ...props, children })
export const toText = child
