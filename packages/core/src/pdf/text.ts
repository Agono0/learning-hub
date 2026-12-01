/**
 * The PDF text layer as words with boxes, and the reading order they are selected in (spec 18/02
 * PDF-002).
 *
 * The extractor gives words; this decides what order they read in on a two-column page, whether a page
 * has a text layer at all, and whether the layer is trustworthy enough to offer selection on. It works on
 * plain word boxes so it behaves the same in a worker, on the server and in tests.
 */

export interface PdfWord {
  text: string
  /** Page fraction, 0 to 1 from the left edge. */
  x: number
  /** Page fraction, 0 to 1 from the top edge. */
  y: number
  w: number
  h: number
}

/** Two words whose boxes share a column if their horizontal centres are within this share of the page. */
const COLUMN_TOLERANCE = 0.12
/** A gutter narrower than this share of the page is a word gap, not a column break. */
export const MIN_GUTTER = 0.04

export function pageHasText(words: readonly PdfWord[]): boolean {
  return words.some((w) => w.text.trim() !== '')
}

export function pageText(words: readonly PdfWord[]): string {
  return words
    .map((w) => w.text)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * How many columns the page reads in: 2 when a gutter runs down the middle with words on both sides and
 * nothing crossing it, otherwise 1. A page with one wide table is therefore still one column.
 */
export function detectColumns(words: readonly PdfWord[]): 1 | 2 {
  const solid = words.filter((w) => w.text.trim() !== '')
  if (solid.length < 4) return 1
  const centre = 0.5
  const left = solid.filter((w) => w.x + w.w / 2 < centre - MIN_GUTTER / 2)
  const right = solid.filter((w) => w.x + w.w / 2 > centre + MIN_GUTTER / 2)
  if (left.length < 2 || right.length < 2) return 1
  const gutterLeft = Math.max(...left.map((w) => w.x + w.w))
  const gutterRight = Math.min(...right.map((w) => w.x))
  if (gutterRight - gutterLeft < MIN_GUTTER) return 1
  // A box wide enough to cross the middle makes the page one column, whatever the margins do.
  if (solid.some((w) => w.x < centre - MIN_GUTTER / 2 && w.x + w.w > centre + MIN_GUTTER / 2))
    return 1
  // A word crossing the gutter means the page is not two columns.
  const crossing = solid.filter((w) => w.x < gutterLeft && w.x + w.w > gutterRight)
  return crossing.length === 0 ? 2 : 1
}

/** Words in reading order: down each column in turn on a two-column page, top to bottom otherwise. */
export function readingOrder(words: readonly PdfWord[]): PdfWord[] {
  const columns = detectColumns(words)
  const byLine = (a: PdfWord, b: PdfWord) => a.y - b.y || a.x - b.x
  if (columns === 1) return [...words].sort(byLine)
  const centre = 0.5
  const left = words.filter((w) => w.x + w.w / 2 <= centre).sort(byLine)
  const right = words.filter((w) => w.x + w.w / 2 > centre).sort(byLine)
  return [...left, ...right]
}

/** Selection text for a range of words in reading order, lines joined by a space. */
export function selectionText(words: readonly PdfWord[], from: number, to: number): string {
  const ordered = readingOrder(words)
  const a = Math.max(0, Math.min(from, to))
  const b = Math.min(ordered.length, Math.max(from, to) + 1)
  return pageText(ordered.slice(a, b))
}

const PRESENTATION = /[\uFB50-\uFDFF\uFE70-\uFEFF]/
const RTL = /[\u0590-\u08FF]/

/** True when the layer stores Arabic presentation forms rather than logical characters. */
export function hasPresentationForms(text: string): boolean {
  return PRESENTATION.test(text)
}

/**
 * The text in logical order for display. A layer that stores presentation forms is shown right to left
 * by reversing each run, so the reader never displays joined forms in the wrong order.
 */
export function toLogicalOrder(text: string): string {
  if (!PRESENTATION.test(text)) return text
  return text
    .split(/(\s+)/)
    .map((part) => (PRESENTATION.test(part) ? [...part].reverse().join('') : part))
    .join('')
}

export function isRightToLeft(text: string): boolean {
  return RTL.test(text)
}

/** Share of characters that are letters, digits, punctuation or space. Garbage layers score low. */
export function textConfidence(text: string): number {
  const chars = [...text]
  if (chars.length === 0) return 1
  const good = chars.filter((c) => /[\p{L}\p{N}\p{P}\p{Zs}]/u.test(c)).length
  return good / chars.length
}

/** Below this share the page is flagged with a low confidence marker instead of offering selection. */
export const MIN_TEXT_CONFIDENCE = 0.9

export type TextLayerState = 'text' | 'image-only' | 'unreliable'

export function textLayerState(words: readonly PdfWord[]): TextLayerState {
  if (!pageHasText(words)) return 'image-only'
  return textConfidence(pageText(words)) >= MIN_TEXT_CONFIDENCE ? 'text' : 'unreliable'
}
