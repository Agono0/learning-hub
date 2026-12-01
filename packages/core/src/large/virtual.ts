/**
 * Position, count and focus for a virtualized list (LDG-001).
 *
 * A list that renders only twenty rows out of twelve hundred tells a screen reader it has twenty
 * items, because that is all the accessibility tree can see. This module is the fix at the data
 * level: each rendered row carries the real set size and its own position, the visible window keeps
 * the focused row mounted instead of unmounting it, and a count line says which slice is on screen.
 * It is pure arithmetic over the same numbers `windowRange` uses, so it can be asserted without a
 * browser and used by any renderer, not only the React one.
 *
 * What it does not do: it does not decide the window (that is `windowRange` in
 * `apps/web/src/lib/use-windowed-list.ts`) and it does not own any text (the count line template is
 * `a16.large.count` in `i18n/catalogs/lanes/a16-large-lists.ts`).
 */

/** The three accessibility attributes every rendered row needs. */
export interface RowA11yProps {
  role: 'listitem'
  'aria-setsize': number
  'aria-posinset': number
}

/**
 * Set size and position for one rendered row (LDG-001 rules 1 and 5).
 *
 * `index` is zero based and `itemCount` is the whole list, not the rendered slice. An index outside
 * the list is clamped, so a renderer that briefly holds a stale index still emits a legal position
 * rather than a zero or a negative one, which assistive tech reads as "unknown".
 */
export function rowA11yProps(index: number, itemCount: number): RowA11yProps {
  const total = Math.max(0, Math.floor(itemCount))
  const last = Math.max(0, total - 1)
  const clamped = Math.min(Math.max(0, Math.floor(index)), last)
  return { role: 'listitem', 'aria-setsize': total, 'aria-posinset': clamped + 1 }
}

/** The part of the visible window the count line needs. */
export interface WindowSlice {
  startIndex: number
  endIndex: number
}

/** A one-based, inclusive range of the items on screen. */
export interface CountLineParts {
  from: number
  to: number
  total: number
}

/**
 * The one-based range shown by a window, or null when nothing is shown (LDG-008 rule 8).
 *
 * A window that has scrolled past the end, and an empty list, both return null: the caller then says
 * "no items" instead of "showing 1201 to 1200 of 1200".
 */
export function countLineParts(slice: WindowSlice, itemCount: number): CountLineParts | null {
  const total = Math.max(0, Math.floor(itemCount))
  if (total === 0) return null
  const start = Math.min(Math.max(0, Math.floor(slice.startIndex)), total)
  const end = Math.min(Math.max(start, Math.floor(slice.endIndex)), total)
  if (end <= start) return null
  return { from: start + 1, to: end, total }
}

/** A window with the pixel offset a renderer positions the slice at. */
export interface WindowGeometry {
  startIndex: number
  endIndex: number
  offsetY: number
  totalHeight: number
}

/**
 * The focused row to render on top of the window, or null (LDG-001 rule 3, LDG-008 rule 7).
 *
 * Keyboard focus on a row that scrolls out of the window unmounts the row, and the browser drops the
 * focus to the body, so the next Tab starts from the top of the page. The fix is not to grow the
 * window, which would render hundreds of rows for one focus far away, and not to move it, which would
 * show blank space at the current scroll position. It is to render that one row as well, at its own
 * absolute offset: off screen, out of the way, and still in the document, so the focus stays put.
 */
export function focusedRowOutside(
  slice: WindowSlice,
  focusedIndex: number | null,
  itemCount: number,
): number | null {
  if (focusedIndex === null) return null
  const index = Math.floor(focusedIndex)
  if (index < 0 || index >= Math.max(0, Math.floor(itemCount))) return null
  if (index >= slice.startIndex && index < slice.endIndex) return null
  return index
}

/** One page of scrolling in the given direction, clamped to the list (LDG-001 rule 2). */
export function pageScrollTop(opts: {
  direction: 'pageUp' | 'pageDown'
  scrollTop: number
  viewportHeight: number
  totalHeight: number
}): number {
  const { direction, scrollTop, viewportHeight, totalHeight } = opts
  const maxScroll = Math.max(0, totalHeight - viewportHeight)
  const page = Math.max(0, viewportHeight)
  const next = direction === 'pageDown' ? scrollTop + page : scrollTop - page
  return Math.min(Math.max(0, next), maxScroll)
}

/** Scroll position that puts one item at the top of the viewport (LDG-001 rule 4). */
export function scrollTopForIndex(opts: {
  index: number
  rowHeight: number
  viewportHeight: number
  totalHeight: number
}): number {
  const { index, rowHeight, viewportHeight, totalHeight } = opts
  if (rowHeight <= 0) return 0
  const maxScroll = Math.max(0, totalHeight - viewportHeight)
  const wanted = Math.max(0, Math.floor(index)) * rowHeight
  return Math.min(Math.max(0, wanted), maxScroll)
}
