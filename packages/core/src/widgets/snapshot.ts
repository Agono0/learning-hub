/**
 * Widget and lock screen snapshots (spec 16.02 MOB-007).
 *
 * A widget reads from a shared snapshot store and never makes a network call
 * in the widget process. The snapshot refreshes when the app goes to the
 * background and at most every fifteen minutes. A home screen widget shows
 * today's due count, the next review time and a start action; a lock screen
 * widget shows the due count only, with no page titles and no deck names. A
 * snapshot older than 24 hours renders a last-updated line instead of a
 * count. Widgets follow the system light and dark theme.
 *
 * Pure: the caller stores the snapshot.
 */

export const REFRESH_INTERVAL_MS = 15 * 60 * 1000
export const STALE_AFTER_MS = 24 * 60 * 60 * 1000

export interface WidgetSnapshot {
  dueCount: number
  nextDueAt: number | null
  updatedAt: number
  theme: 'light' | 'dark'
  /** Never rendered on the lock screen. */
  deckName?: string
}

export type Surface = 'home' | 'lock'

export type WidgetView =
  | { kind: 'count'; dueCount: number; nextDueAt: number | null; theme: 'light' | 'dark' }
  | { kind: 'last-updated'; updatedAt: number; theme: 'light' | 'dark' }

/** A stale snapshot shows the last-updated line instead of a count, on both surfaces. */
export function renderWidget(
  snapshot: WidgetSnapshot | null,
  surface: Surface,
  nowMs: number,
): WidgetView | null {
  if (!snapshot) return null
  if (nowMs - snapshot.updatedAt > STALE_AFTER_MS)
    return { kind: 'last-updated', updatedAt: snapshot.updatedAt, theme: snapshot.theme }
  return {
    kind: 'count',
    dueCount: snapshot.dueCount,
    nextDueAt: surface === 'lock' ? null : snapshot.nextDueAt,
    theme: snapshot.theme,
  }
}

/** The snapshot refreshes on background, and otherwise no more often than every fifteen minutes. */
export function shouldRefresh(input: {
  lastRefreshAt: number | null
  nowMs: number
  backgrounded: boolean
}): boolean {
  if (input.backgrounded) return true
  return input.lastRefreshAt === null || input.nowMs - input.lastRefreshAt >= REFRESH_INTERVAL_MS
}

/** Nothing about a deck or a page ever reaches the lock screen. */
export function lockScreenSafe(snapshot: WidgetSnapshot): Omit<WidgetSnapshot, 'deckName'> {
  const { deckName: _deckName, ...rest } = snapshot
  return rest
}

/** Tapping the widget opens the review screen directly, never the home tab. */
export function tapTarget(): 'review' {
  return 'review'
}

/** The widget follows the system theme. */
export function themeFor(systemTheme: 'light' | 'dark'): 'light' | 'dark' {
  return systemTheme
}
