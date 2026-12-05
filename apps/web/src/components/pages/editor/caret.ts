/**
 * Caret geometry for a textarea, without a library: a hidden mirror element with
 * the same text styles holds the text before the caret, and a marker span at the
 * end gives the caret position. Works for RTL because the mirror copies `direction`.
 */

const COPIED = [
  'direction',
  'boxSizing',
  'width',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'letterSpacing',
  'lineHeight',
  'textAlign',
  'textTransform',
  'tabSize',
  'whiteSpace',
  'wordBreak',
  'overflowWrap',
] as const

/** Viewport coordinates of the caret at `offset` inside `el` (default: its selection start). */
export function caretRect(
  el: HTMLTextAreaElement,
  offset = el.selectionStart,
): { left: number; top: number; bottom: number } {
  const doc = el.ownerDocument
  const mirror = doc.createElement('div')
  const cs = doc.defaultView!.getComputedStyle(el)
  for (const p of COPIED) mirror.style[p as never] = cs[p as never]
  mirror.style.position = 'absolute'
  mirror.style.visibility = 'hidden'
  mirror.style.top = '0'
  mirror.style.left = '-9999px'
  mirror.style.whiteSpace = 'pre-wrap'
  mirror.style.overflow = 'hidden'
  mirror.textContent = el.value.slice(0, offset)
  const marker = doc.createElement('span')
  marker.textContent = el.value.slice(offset) || '.'
  mirror.appendChild(marker)
  doc.body.appendChild(mirror)
  const box = el.getBoundingClientRect()
  const lineHeight = Number.parseFloat(cs.lineHeight) || Number.parseFloat(cs.fontSize) * 1.4
  const rtl = cs.direction === 'rtl'
  const markerLeft = marker.offsetLeft
  const left = rtl ? box.right - (mirror.offsetWidth - markerLeft) : box.left + markerLeft
  const top = box.top + marker.offsetTop - el.scrollTop
  doc.body.removeChild(mirror)
  return { left, top, bottom: top + lineHeight }
}
