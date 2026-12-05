/**
 * How the reader moves through a document (spec 18/42 PTN-001).
 *
 * Three ways to read: continuous scroll, one page at a time, and paged pairs on a wide screen. The choice is
 * per document, and switching keeps the place, so a reader who changes their mind does not lose where they
 * were. Turning a page is instant when the reader asked for less motion, and in a right-to-left document the
 * left arrow is the one that goes forward.
 */

export type PageFlowMode = 'scroll' | 'page' | 'paged'

export interface PageFlowModeInfo {
  id: PageFlowMode
  nameKey: string
  /** The one line under the name in the mode menu, so the choice is not a bare word. */
  hintKey: string
}

export const PAGE_FLOW_MODES: readonly PageFlowModeInfo[] = [
  { id: 'scroll', nameKey: 'l6.reader.flow.scroll', hintKey: 'l6.reader.flow.scrollHint' },
  { id: 'page', nameKey: 'l6.reader.flow.page', hintKey: 'l6.reader.flow.pageHint' },
  { id: 'paged', nameKey: 'l6.reader.flow.paged', hintKey: 'l6.reader.flow.pagedHint' },
]

/** The stored mode, falling back to continuous scroll: the mode that needs no explanation. */
export function pageFlowMode(stored: unknown): PageFlowMode {
  return stored === 'page' || stored === 'paged' ? stored : 'scroll'
}

/** True when a mode shows one page at a time, which is what makes a page turn meaningful. */
export function isPagedMode(mode: PageFlowMode): boolean {
  return mode !== 'scroll'
}

export interface PageTurn {
  direction: 'next' | 'previous'
  /** True when the turn must not animate (reduced motion, or an e-ink page). */
  instant: boolean
}

/**
 * The turn a key means. Arrows and the page keys turn; in a right-to-left document left is forward, because
 * that is the direction the reader's eyes already travel.
 */
export function turnForKey(
  key: string,
  opts: { rtl?: boolean; reducedMotion?: boolean } = {},
): PageTurn | null {
  const rtl = opts.rtl === true
  const instant = opts.reducedMotion === true
  switch (key) {
    case 'ArrowRight':
    case 'PageDown':
      return { direction: rtl ? 'previous' : 'next', instant }
    case 'ArrowLeft':
    case 'PageUp':
      return { direction: rtl ? 'next' : 'previous', instant }
    default:
      return null
  }
}

/**
 * The place to land after a mode switch: the same share of the document. Scroll has no pages, so the fraction
 * is what both modes agree on.
 */
export function positionAfterModeSwitch(
  from: PageFlowMode,
  to: PageFlowMode,
  position: { page: number; pageCount: number; fraction: number },
): { page: number; fraction: number } {
  if (from === to) return { page: position.page, fraction: position.fraction }
  const fraction = Math.min(1, Math.max(0, position.fraction))
  if (!isPagedMode(to)) return { page: position.page, fraction }
  const pageCount = Math.max(1, position.pageCount)
  const page = Math.min(pageCount, Math.max(1, Math.round(fraction * (pageCount - 1)) + 1))
  return { page, fraction }
}

/** The columns a mode shows on a wide screen: paged mode pairs two pages, the others show the text as it flows. */
export function pagesPerView(mode: PageFlowMode, widthPx: number): 1 | 2 {
  return mode === 'paged' && widthPx >= 900 ? 2 : 1
}
