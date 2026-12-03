/**
 * Dual page and spread layout (spec 18/23 BMK-007).
 *
 * A wide screen can show two pages at once. The pairing has a cover offset for a book whose first page stands
 * alone, and it mirrors for a right-to-left document so the first page of a spread is the right one. A spread
 * is a view, never a state: one tap returns to a single page, and annotations are made on whichever page of the
 * pair is on screen, both of which this module names.
 */

/** Spread from this width up (the spec's proposal). */
export const SPREAD_MIN_WIDTH = 900
export const MIN_ZOOM = 0.5
export const MAX_ZOOM = 4

export type SpreadMode = 'single' | 'spread'

export function spreadMode(widthPx: number): SpreadMode {
  return widthPx >= SPREAD_MIN_WIDTH ? 'spread' : 'single'
}

export interface PagePair {
  /** The page on the left, or null when that side is empty. */
  left: number | null
  right: number | null
}

/**
 * The pages shown beside each other for `page`. Without the cover offset pages pair (1,2), (3,4); with it the
 * cover stands alone on the right and the rest pair (2,3), (4,5). A right-to-left document swaps the sides.
 */
export function pairPages(
  page: number,
  opts: { coverOffset?: boolean; rtl?: boolean } = {},
): PagePair {
  const safe = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1
  let pair: PagePair
  if (opts.coverOffset === true) {
    if (safe <= 1) {
      pair = { left: null, right: 1 }
    } else {
      const left = safe % 2 === 0 ? safe : safe - 1
      pair = { left, right: left + 1 }
    }
  } else {
    const left = safe % 2 === 1 ? safe : safe - 1
    pair = { left, right: left + 1 }
  }
  return opts.rtl === true ? { left: pair.right, right: pair.left } : pair
}

/** The pages a spread shows, which is where annotations can be made. */
export function pagesInSpread(pair: PagePair): number[] {
  const out: number[] = []
  if (pair.left !== null) out.push(pair.left)
  if (pair.right !== null) out.push(pair.right)
  return out
}

export function toggleSpread(mode: SpreadMode): SpreadMode {
  return mode === 'spread' ? 'single' : 'spread'
}

/** Zoom applies to the whole spread, so both pages stay at one scale. */
export function spreadZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
}

/** The page the reader is reading inside a spread: the one they came from, clamped to the pair. */
export function currentPageInSpread(page: number, pair: PagePair): number | null {
  const pages = pagesInSpread(pair)
  if (pages.includes(page)) return page
  return pages[0] ?? null
}
