/**
 * Ink on right to left pages (spec 18/37 VRT-006).
 *
 * A right to left notebook is the same notebook bound on the other side: the binding moves to the right, the inner
 * margin moves with it, and the pages turn the other way. What does not change is the ink. A stroke drawn on a page
 * is a set of points on that page, and mirroring it because the page reads right to left would move the reader's own
 * handwriting, which is the one thing on the page that must stay where it was put.
 */

export type PageDirection = 'rtl' | 'ltr'
export type Side = 'left' | 'right'

export interface Margins {
  inner: number
  outer: number
  top: number
  bottom: number
}

export interface PageLayout {
  binding: Side
  margins: { left: number; right: number; top: number; bottom: number }
  /** The edge the page number sits on, which follows the binding. */
  folioSide: Side
}

/** The binding sits on the right for a right to left notebook, so the inner margin is the right one. */
export function pageLayout(direction: PageDirection, margins: Margins): PageLayout {
  const binding: Side = direction === 'rtl' ? 'right' : 'left'
  return {
    binding,
    margins: {
      left: direction === 'rtl' ? margins.outer : margins.inner,
      right: direction === 'rtl' ? margins.inner : margins.outer,
      top: margins.top,
      bottom: margins.bottom,
    },
    folioSide: direction === 'rtl' ? 'left' : 'right',
  }
}

/**
 * Cornell note columns, mirrored: the cue column follows the binding and the summary band stays at the foot. A cue
 * column that stayed on the left in an Arabic notebook would leave the writing area starting at the spine.
 */
export function cornellColumns(
  direction: PageDirection,
  width: number,
  cueShare = 0.3,
): { cue: { side: Side; width: number }; notes: { side: Side; width: number } } {
  const cueWidth = Math.round(width * cueShare)
  return direction === 'rtl'
    ? { cue: { side: 'right', width: cueWidth }, notes: { side: 'left', width: width - cueWidth } }
    : { cue: { side: 'left', width: cueWidth }, notes: { side: 'right', width: width - cueWidth } }
}

/** Page order in display order: page one is on the right in a right to left notebook. */
export function displayOrder(direction: PageDirection, count: number): number[] {
  const pages = Array.from({ length: Math.max(0, count) }, (_, i) => i + 1)
  return direction === 'rtl' ? pages.reverse() : pages
}

/**
 * The strokes, unchanged. This exists as a function so the test that flips the page direction and compares every
 * point says what it is proving instead of leaving the guarantee implicit.
 */
export function strokesForDirection<T>(direction: PageDirection, strokes: readonly T[]): T[] {
  void direction
  return [...strokes]
}

/** An export keeps the page direction so the notebook opens the same way in another app. */
export function exportDirection(direction: PageDirection): { pageDirection: PageDirection } {
  return { pageDirection: direction }
}

/**
 * The toolbar follows the interface language, not the page. An English interface with an Arabic notebook keeps its
 * tools where the reader's own language puts them.
 */
export function toolbarDirection(interfaceLocale: string): PageDirection {
  const primary = interfaceLocale.toLowerCase().split(/[-_]/)[0]!
  return ['ar', 'he', 'fa', 'ur'].includes(primary) ? 'rtl' : 'ltr'
}
