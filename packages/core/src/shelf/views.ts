/**
 * Shelf views (spec 18.66 SHL-001). Grid and list over the same rows, with text progress and RTL kept straight.
 */

export const VIEW_MODES = ['grid', 'list'] as const
export type ViewMode = (typeof VIEW_MODES)[number]

export const DENSITIES = ['comfortable', 'compact'] as const
export type Density = (typeof DENSITIES)[number]

export interface ShelfCard {
  id: string
  title: string
  /** Rule 2: the progress is text, never the bar alone. */
  progressText: { key: string; params: Record<string, string> }
  percent: number
  /** Rule 5: the row decides its own direction, so mixed titles read correctly in either page direction. */
  dir: 'ltr' | 'rtl' | 'auto'
}

export interface ShelfView {
  mode: ViewMode
  density: Density
  columns: number
  cards: ShelfCard[]
}

/** Rule 3: density decides how many cards fit, and the same number drives the keyboard grid. */
export function columnsFor(mode: ViewMode, density: Density): number {
  if (mode === 'list') return 1
  return density === 'compact' ? 3 : 2
}

export function buildView(
  rows: readonly { id: string; title: string; percent: number; dir?: 'ltr' | 'rtl' | 'auto' }[],
  mode: ViewMode,
  density: Density,
): ShelfView {
  return {
    mode,
    density,
    columns: columnsFor(mode, density),
    cards: rows.map((row) => ({
      id: row.id,
      title: row.title,
      percent: row.percent,
      progressText: {
        key: 'l6y.shelf.progress',
        params: { percent: String(Math.round(row.percent)) },
      },
      dir: row.dir ?? 'auto',
    })),
  }
}

/**
 * Rule 4: arrow keys move through the same grid the eye sees, so Down moves by the column count and Left and
 * Right never wrap onto the previous or next row.
 */
export function moveFocus(
  index: number,
  key: 'left' | 'right' | 'up' | 'down',
  columns: number,
  count: number,
): number {
  if (count === 0) return 0
  const at = Math.max(0, Math.min(count - 1, index))
  const rowStart = at - (at % columns)
  const rowEnd = Math.min(count - 1, rowStart + columns - 1)
  if (key === 'left') return at === rowStart ? at : at - 1
  if (key === 'right') return at === rowEnd ? at : at + 1
  if (key === 'up') return at - columns < 0 ? at : at - columns
  return Math.min(count - 1, at + columns)
}
