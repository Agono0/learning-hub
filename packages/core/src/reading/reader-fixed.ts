/**
 * Fixed-layout pages in a right-to-left book (spec 18/25 EPB-004, 18/37 VRT-001).
 *
 * A fixed-layout EPUB is a book of finished pages: the page is an image or a pre-paginated XHTML document, and the
 * reader's job is to show it whole rather than reflow it. Arabic textbooks are where this meets direction, and it is
 * where the mirroring is easiest to get wrong, because two different things change at once:
 *
 * - **Reading order** does not change. Page 2 still comes after page 1, and "next" still means the next page.
 * - **Physical placement** does mirror. On a spread, the first page in reading order sits on the right in a
 *   right-to-left book and on the left in a left-to-right one, so the reader's eye starts where the book starts.
 *
 * The layout planner in `epub-fixed.ts` decides *whether* a book is fixed and keeps its page images under a bound. This
 * module decides which page is shown where, and which page a turn lands on.
 */

import type { BookDirection } from './reader-direction'

export type PageSide = 'left' | 'right'

export interface FixedPage {
  /** Position in reading order, from 0. */
  index: number
  href: string
  /** The page's text, when the file carries one. Screen readers read this instead of the image. */
  text?: string | null
}

/** One spread: the pages a reader sees at once, in reading order (first element is read first). */
export interface Spread {
  pages: FixedPage[]
  /** Which side the first page of the spread sits on. */
  firstSide: PageSide
}

export function clampPage(index: number, count: number): number {
  if (count <= 0) return 0
  const n = Math.trunc(index) || 0
  return Math.max(0, Math.min(count - 1, n))
}

/**
 * The side the first page of a spread sits on. This is the mirror: the same page index is on the left in an LTR book
 * and on the right in an RTL one, so the reader's eye starts at the spine's opposite edge.
 */
export function firstPageSide(direction: BookDirection): PageSide {
  return direction === 'rtl' ? 'right' : 'left'
}

/** The side a single page occupies when it is shown alone: a recto is on the right in both directions. */
export function singlePageSide(direction: BookDirection, index: number): PageSide {
  const first = firstPageSide(direction)
  const second = first === 'right' ? 'left' : 'right'
  return index % 2 === 0 ? first : second
}

/**
 * The spread that holds a page. A spread of two pages is read in order; the first page of the pair is the one the
 * reader's eye reaches first, and its side is the direction's.
 */
export function spreadAt(
  pages: readonly FixedPage[],
  index: number,
  direction: BookDirection,
  pagesPerSpread = 2,
): Spread {
  const count = pages.length
  if (count === 0) return { pages: [], firstSide: firstPageSide(direction) }
  const per = Math.max(1, Math.trunc(pagesPerSpread))
  const at = clampPage(index, count)
  const start = Math.floor(at / per) * per
  return {
    pages: pages.slice(start, start + per),
    firstSide: firstPageSide(direction),
  }
}

/** The page a turn lands on: the next page in reading order, or null at either end. Never wraps. */
export function turnFrom(
  count: number,
  index: number,
  action: 'next' | 'prev',
  pagesPerSpread = 1,
): number | null {
  if (count <= 0) return null
  const step = Math.max(1, Math.trunc(pagesPerSpread))
  const at = clampPage(index, count)
  const target = action === 'next' ? at + step : at - step
  if (target < 0 || target >= count) return null
  return target
}

/** Pages in reading order. Direction changes where they sit, never the order they are read in. */
export function readingOrder(pages: readonly FixedPage[]): FixedPage[] {
  return [...pages].sort((a, b) => a.index - b.index)
}

/**
 * The label a page shows: its number in reading order, from 1.
 *
 * The counter is a pair of numbers around a slash, so the renderer must isolate it (`dir="ltr"` on the element or a
 * bidi isolate): inside a right-to-left block, "1 / 128" is laid out as "128 / 1" and the reader sees the wrong page
 * number. Found by rendering the spread and looking at it, not by reading the code.
 */
export function pageLabel(index: number, count: number): string {
  return `${clampPage(index, count) + 1} / ${count}`
}

/**
 * The counter with the direction it must be rendered in.
 *
 * A counter is a number pair around a slash, and inside a right-to-left block it lays out as `128 / 1` on the page that
 * is page one of 128: the slash is neutral between two numbers and the block's direction decides. The renderer gets the
 * direction from here instead of remembering it, so the counter cannot come back wrong.
 */
export function pageCounter(index: number, count: number): { text: string; dir: 'ltr' } {
  return { text: pageLabel(index, count), dir: 'ltr' }
}
