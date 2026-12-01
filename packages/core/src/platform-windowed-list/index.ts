/**
 * @file index.ts
 * @description Fixed-row windowing math (spec 25, PLAT-995).
 *
 * Pure, no I/O and no dependency. `windowRange` decides the visible rows from the scroll position
 * plus overscan above and below, so fast scrolling never shows blank space (rule 1). Rows are
 * uniform height, which is what keeps the math O(1) (rule 3); the slice is keyed by stable id, not
 * by position within the window (rule 5).
 */

export interface WindowRange {
  /** First row index to render, clamped to zero. */
  startIndex: number
  /** One past the last row index to render, clamped to the item count. */
  endIndex: number
  /** Pixel offset for the positioned slice. */
  offsetY: number
  /** The spacer's height: item count times row height. */
  totalHeight: number
}

/** Rows rendered beyond the viewport on each side (rule 1). */
export const DEFAULT_OVERSCAN = 4

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function windowRange(options: {
  scrollTop: number
  viewportHeight: number
  rowHeight: number
  itemCount: number
  overscan?: number
}): WindowRange {
  const { scrollTop, viewportHeight, rowHeight, itemCount, overscan = DEFAULT_OVERSCAN } = options
  const totalHeight = itemCount * rowHeight
  if (itemCount === 0 || rowHeight <= 0) {
    return { startIndex: 0, endIndex: 0, offsetY: 0, totalHeight: 0 }
  }
  const firstVisible = Math.floor(Math.max(0, scrollTop) / rowHeight)
  const startIndex = clamp(firstVisible - overscan, 0, itemCount)
  const visibleCount = Math.ceil(viewportHeight / rowHeight) + 1
  const endIndex = clamp(firstVisible + visibleCount + overscan, 0, itemCount)
  return { startIndex, endIndex, offsetY: startIndex * rowHeight, totalHeight }
}

/** The DOM nodes a window costs, for the acceptance check (rule 2). */
export function renderedRowCount(range: WindowRange): number {
  return Math.max(0, range.endIndex - range.startIndex)
}

/** Variable heights need measurement machinery, not a heavier dependency (rule 3, notes). */
export function supportsVariableRowHeights(): false {
  return false
}

/** Virtualization stays dependency-free by design (rule 4). */
export function addsDependency(): false {
  return false
}

/** Row identity in the slice is the row's own id, never its index within the window (rule 5). */
export function rowKey<T extends { id: string | number }>(row: T): string | number {
  return row.id
}
