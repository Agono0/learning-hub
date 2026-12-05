/**
 * Keyboard focus order across a designed surface (DSG-300).
 *
 * AS-BUILT: `../layout-engine/grid.ts` already owns `readingOrder()` for resolved slots and
 * `mirrorBox()` for RTL. This module is the focus layer on top: it turns placements into tab
 * stops, collapses a widget with many interactive children into one stop with inner arrow
 * navigation, and decides where focus goes when the focused widget disappears.
 *
 * Pure and dependency-free; the React side (`apps/web/src/components/designer/FocusManager.tsx`)
 * only wires these decisions to the DOM.
 */

/** A widget with more than this many interactive children gets one tab stop (DSG-300 rule 2). */
export const FOCUS_COLLAPSE_THRESHOLD = 5

/** Columns in the logical grid; x is counted from the inline start edge (DSG-304 rule 3). */
export const FOCUS_GRID_COLUMNS = 12

export type SurfaceDirection = 'ltr' | 'rtl'

export interface FocusablePlacement {
  id: string
  /** Logical x, counted from the inline start edge. */
  x: number
  y: number
  w?: number
  /** Interactive descendants (links, buttons, inputs) inside the widget. */
  interactiveChildren?: number
  /** False for a widget that is not mounted yet (lazy, off-screen). */
  mounted?: boolean
  /** True while a widget is showing its error card. */
  errored?: boolean
}

export interface FocusOrderOptions {
  direction?: SurfaceDirection
  columns?: number
}

/**
 * Physical x in an LTR frame. In RTL the grid mirrors, so a placement keeps its stored logical x
 * and renders from the right edge (DSG-304 rule 3): same data, mirrored geometry.
 */
export function physicalX(
  placement: FocusablePlacement,
  direction: SurfaceDirection = 'ltr',
  columns = FOCUS_GRID_COLUMNS,
): number {
  const width = placement.w ?? 1
  return direction === 'rtl' ? columns - placement.x - width : placement.x
}

/**
 * Distance from the inline start edge to a placement's start edge, in columns.
 *
 * `x` is counted from the inline start (DSG-304 rule 3), so this distance is `x` in both
 * directions: in RTL the renderer mirrors the columns, not the stored data. Deriving it from the
 * physical box keeps the mirror in one place instead of a second copy of it.
 */
function inlineStartColumn(
  placement: FocusablePlacement,
  direction: SurfaceDirection,
  columns: number,
): number {
  const width = placement.w ?? 1
  return direction === 'rtl'
    ? columns - (physicalX(placement, 'rtl', columns) + width)
    : physicalX(placement, 'ltr', columns)
}

/**
 * Tab order equals visual reading order: rows top to bottom, and within a row from the inline
 * start edge, so an RTL surface reads right to left from the same stored layout (DSG-300
 * acceptance 1).
 *
 * Order by the inline-start distance, never by `physicalX` itself: `physicalX` ascending is left
 * to right in the physical frame, and an RTL surface reads the other way. This module ordered by
 * `physicalX` before the designer focus manager existed, which reversed RTL reading order.
 */
export function focusOrder(
  placements: readonly FocusablePlacement[],
  options: FocusOrderOptions = {},
): string[] {
  const direction = options.direction ?? 'ltr'
  const columns = options.columns ?? FOCUS_GRID_COLUMNS
  return [...placements]
    .sort(
      (a, b) =>
        a.y - b.y ||
        inlineStartColumn(a, direction, columns) - inlineStartColumn(b, direction, columns) ||
        a.id.localeCompare(b.id),
    )
    .map((p) => p.id)
}

/**
 * Placements that can take focus at all. An unmounted (lazy, off-screen) widget is skipped so
 * focus never lands on something invisible (DSG-300 rule 4).
 */
export function focusablePlacements(
  placements: readonly FocusablePlacement[],
): FocusablePlacement[] {
  return placements.filter((p) => p.mounted !== false)
}

export interface TabStop {
  id: string
  /** True when the widget takes one stop and navigates its children with arrow keys. */
  collapsed: boolean
}

/** One tab stop per widget; a widget with more than five interactive children collapses (rule 2). */
export function tabStops(
  placements: readonly FocusablePlacement[],
  options: FocusOrderOptions = {},
): TabStop[] {
  const order = focusOrder(focusablePlacements(placements), options)
  const byId = new Map(placements.map((p) => [p.id, p]))
  return order.map((id) => ({
    id,
    collapsed: (byId.get(id)?.interactiveChildren ?? 0) > FOCUS_COLLAPSE_THRESHOLD,
  }))
}

export interface SkipLinks {
  /** Jumps from the app navigation to the first widget. */
  toWidgets: string | null
  /** Jumps from the end of the surface back to the app navigation. */
  toNavigation: 'navigation'
}

/** A skip link sits before the first widget and after the last (rule 3). */
export function skipLinks(
  placements: readonly FocusablePlacement[],
  options: FocusOrderOptions = {},
): SkipLinks {
  const order = focusOrder(focusablePlacements(placements), options)
  return { toWidgets: order[0] ?? null, toNavigation: 'navigation' }
}

export interface FocusAfterChange {
  /** Widget that keeps focus, or null when the surface is empty. */
  id: string | null
  /** True when focus had to move because the focused widget was removed. */
  moved: boolean
  /** Screen-reader announcement when focus moved. */
  announce: string | null
}

/**
 * After a layout change the focused widget keeps focus; if it was removed, focus goes to the next
 * surviving widget in reading order, else the previous one, and the move is announced (rule 7).
 */
export function focusAfterLayoutChange(
  previousOrder: readonly string[],
  focusedId: string,
  nextPlacements: readonly FocusablePlacement[],
  options: FocusOrderOptions = {},
): FocusAfterChange {
  const nextOrder = focusOrder(focusablePlacements(nextPlacements), options)
  if (nextOrder.includes(focusedId)) return { id: focusedId, moved: false, announce: null }
  const index = previousOrder.indexOf(focusedId)
  const after = index >= 0 ? previousOrder.slice(index + 1) : []
  const before = index >= 0 ? previousOrder.slice(0, index).reverse() : []
  const survivor =
    [...after, ...before].find((id) => nextOrder.includes(id)) ?? nextOrder[0] ?? null
  return {
    id: survivor,
    moved: survivor !== null,
    announce: survivor === null ? null : `focus-moved:${survivor}`,
  }
}

/** A widget showing its error card still offers retry as a tab stop (rule 6). */
export function errorCardTabStops(placements: readonly FocusablePlacement[]): string[] {
  return placements.filter((p) => p.errored).map((p) => p.id)
}
