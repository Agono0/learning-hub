/**
 * Pure layout helpers for the Today page: how registry widgets pair into rows,
 * how a row is keyed and classed, and what the page shows for a given query
 * state. Kept free of React so node-side unit tests cover the rules (spec 06/411).
 */

export type WidgetSpan = 'full' | 'half'

export interface SpanItem {
  id: string
  span: WidgetSpan
}

/**
 * Half-width widgets pair up in reading order (two per row on md+). A full-width
 * widget closes any half-width row that is still open and takes its own row.
 */
export function groupWidgetRows<T extends SpanItem>(items: readonly T[]): T[][] {
  const rows: T[][] = []
  let pendingHalf: T[] = []
  for (const item of items) {
    if (item.span === 'full') {
      if (pendingHalf.length > 0) {
        rows.push(pendingHalf)
        pendingHalf = []
      }
      rows.push([item])
    } else {
      pendingHalf.push(item)
      if (pendingHalf.length === 2) {
        rows.push(pendingHalf)
        pendingHalf = []
      }
    }
  }
  if (pendingHalf.length > 0) rows.push(pendingHalf)
  return rows
}

/**
 * Row wrapper key. Keyed by position, not by the joined widget ids: a reorder that
 * changes which widgets share a row must not remount the row and replay its
 * entrance (the cells carry their own ids as keys).
 */
export function rowKey(rowIndex: number): string {
  return `row-${rowIndex}`
}

/**
 * A row holding any half-width widget keeps the two-column grid, so a lone half
 * widget stays half width instead of stretching across the page. Full-width rows
 * use no grid.
 */
export function rowClassName(row: readonly SpanItem[]): string {
  return row.some((cell) => cell.span === 'half') ? 'grid gap-3 md:grid-cols-2' : ''
}

export type DashboardView = 'loading' | 'error' | 'ready' | 'ready-stale'

/**
 * What the page shows. The error callout replaces the page only when there is
 * nothing to show; a failed background refresh keeps the loaded data and adds a
 * status line instead.
 */
export function dashboardView(state: { hasData: boolean; isError: boolean }): DashboardView {
  if (state.hasData) return state.isError ? 'ready-stale' : 'ready'
  return state.isError ? 'error' : 'loading'
}

/** "just now", "3 minutes ago", "2 hours ago": age of the data on screen. */
export function dataAgeLabel(
  updatedAt: number,
  now: number,
  c: (key: string, fallback: string, params?: Record<string, number>) => string = (_k, f) => f,
): string {
  const sec = Math.max(0, Math.round((now - updatedAt) / 1000))
  if (sec < 45) return c('dash.time.justNow', 'just now')
  const min = Math.round(sec / 60)
  if (min < 60) {
    return c('dash.time.minutesAgo', `${min} minute${min === 1 ? '' : 's'} ago`, { count: min })
  }
  const hr = Math.round(min / 60)
  if (hr < 48) return c('dash.time.hoursAgo', `${hr} hour${hr === 1 ? '' : 's'} ago`, { count: hr })
  const day = Math.round(hr / 24)
  return c('dash.time.daysAgo', `${day} days ago`, { count: day })
}
