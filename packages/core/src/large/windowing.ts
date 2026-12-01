/**
 * The large-list fixture and the windows it must produce (LDG-008).
 *
 * The windowing math lives in one place, `windowRange` in `apps/web/src/lib/use-windowed-list.ts`, and
 * it is already covered by six tests. What was missing is the arithmetic written down: which rows a
 * given scroll position must render, including the positions a browser never reports. This module is
 * that table, as data, so both the web test (against the real `windowRange`) and a core test (against
 * the table's own consistency) assert the same numbers instead of two copies of the math.
 *
 * The gaps this file names are the ones the renderer still has, recorded where a test can see them.
 */

/** The list sizes and geometry the fixture covers. */
export interface WindowingFixture {
  itemCounts: number[]
  rowHeights: number[]
  viewportHeights: number[]
}

/** The fixture (LDG-008 data). */
export const WINDOWING_FIXTURE: WindowingFixture = {
  itemCounts: [0, 1, 20, 1200, 50000],
  rowHeights: [40, 56],
  viewportHeights: [300, 600, 900],
}

/** One scroll position and the window it must produce. */
export interface DocumentedWindow {
  label: string
  scrollTop: number
  viewportHeight: number
  rowHeight: number
  itemCount: number
  overscan: number
  startIndex: number
  endIndex: number
  offsetY: number
  totalHeight: number
}

/**
 * The worked values from the spec, with the arithmetic shown so a failure says why.
 *
 * `visibleCount = ceil(viewportHeight / rowHeight) + 1`, `start = firstVisible - overscan` clamped to
 * zero, `end = firstVisible + visibleCount + overscan` clamped to the item count.
 */
export const DOCUMENTED_WINDOWS: DocumentedWindow[] = [
  {
    label: 'top of a 1200 item list',
    scrollTop: 0,
    viewportHeight: 600,
    rowHeight: 40,
    itemCount: 1200,
    overscan: 4,
    startIndex: 0,
    endIndex: 20,
    offsetY: 0,
    totalHeight: 48000,
  },
  {
    label: 'scrollTop 4000',
    scrollTop: 4000,
    viewportHeight: 600,
    rowHeight: 40,
    itemCount: 1200,
    overscan: 4,
    startIndex: 96,
    endIndex: 120,
    offsetY: 3840,
    totalHeight: 48000,
  },
  {
    label: 'scrollTop past the end, which no browser reports',
    scrollTop: 99999,
    viewportHeight: 600,
    rowHeight: 40,
    itemCount: 1200,
    overscan: 4,
    startIndex: 1200,
    endIndex: 1200,
    offsetY: 48000,
    totalHeight: 48000,
  },
  {
    label: 'a real browser clamps scrollTop to 47400',
    scrollTop: 47400,
    viewportHeight: 600,
    rowHeight: 40,
    itemCount: 1200,
    overscan: 4,
    startIndex: 1181,
    endIndex: 1200,
    offsetY: 47240,
    totalHeight: 48000,
  },
  {
    label: 'an empty list',
    scrollTop: 0,
    viewportHeight: 600,
    rowHeight: 40,
    itemCount: 0,
    overscan: 4,
    startIndex: 0,
    endIndex: 0,
    offsetY: 0,
    totalHeight: 0,
  },
  {
    label: 'a degenerate row height',
    scrollTop: 100,
    viewportHeight: 600,
    rowHeight: 0,
    itemCount: 1200,
    overscan: 4,
    startIndex: 0,
    endIndex: 0,
    offsetY: 0,
    totalHeight: 0,
  },
  {
    label: 'taller rows, 56 px, viewport 900',
    scrollTop: 0,
    viewportHeight: 900,
    rowHeight: 56,
    itemCount: 1200,
    overscan: 4,
    startIndex: 0,
    endIndex: 22,
    offsetY: 0,
    totalHeight: 67200,
  },
]

/**
 * Gaps that were verified by reading the renderer and are still open.
 *
 * They are data rather than prose so a test can pin them: when one is fixed, the entry is deleted and
 * the test that expected it fails, which is the reminder to remove it.
 */
export interface WindowingGap {
  id: string
  /** What is wrong today. */
  detail: string
  /** What fixes it. */
  fix: string
}

/** The gaps that a test asserts are closed (LDG-008 rules 4 to 7). */
export const WINDOWING_GAPS: WindowingGap[] = [
  {
    id: 'rows-have-no-set-size',
    detail:
      'rows carried no aria-setsize or aria-posinset, so a screen reader announced "list, 20 items" for 1200',
    fix: 'rowA11yProps sets both on every row',
  },
  {
    id: 'focus-lost-on-recycle',
    detail: 'a focused row that scrolled out of the window unmounted and focus fell to the body',
    fix: 'rangeWithFocus keeps the focused row rendered',
  },
  {
    id: 'scroll-unthrottled',
    detail: 'the scroll handler wrote state on every scroll event with no frame throttle',
    fix: 'useWindowedList coalesces scroll writes to one per animation frame',
  },
]
