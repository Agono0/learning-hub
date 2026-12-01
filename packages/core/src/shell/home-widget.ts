/**
 * Home screen widget snapshot rules (AMB-1001).
 *
 * The widget draws a cached snapshot the app wrote. It never runs a timer. A
 * snapshot older than a day renders muted and without a streak number, so a
 * stale widget never claims a streak it cannot back.
 */

export const WIDGET_SIZES = ['small', 'medium'] as const
export type WidgetSize = (typeof WIDGET_SIZES)[number]

/** Older than this, the widget is muted and drops the streak (rule 4). */
export const WIDGET_SNAPSHOT_STALE_MS = 24 * 60 * 60 * 1_000

/** Background refresh floor (rule 3). */
export const WIDGET_BACKGROUND_REFRESH_MS = 15 * 60 * 1_000

export interface WidgetSnapshot {
  focusMinutesToday: number
  streakDays: number
  nextBlockTitle?: string | null
  /** When the app wrote it. */
  writtenAt: number
}

export interface WidgetModel {
  size: WidgetSize
  minutes: number | null
  streak: number | null
  nextBlock: string | null
  startButton: boolean
  /** Muted styling for a stale snapshot. */
  muted: boolean
  /** The platform tints the widget, so only the print safe subset is used (rule 6). */
  palette: 'print-safe'
}

/** What each widget size shows (rule 1). */
export function widgetModel(
  snapshot: WidgetSnapshot | null,
  size: WidgetSize,
  nowMs: number,
): WidgetModel {
  const stale = snapshot === null || nowMs - snapshot.writtenAt > WIDGET_SNAPSHOT_STALE_MS
  const medium = size === 'medium'
  return {
    size,
    minutes: stale ? null : Math.max(0, Math.round(snapshot.focusMinutesToday)),
    streak: stale ? null : Math.max(0, Math.round(snapshot.streakDays)),
    nextBlock: stale || !medium ? null : snapshot.nextBlockTitle?.trim() || null,
    startButton: medium,
    muted: stale,
    palette: 'print-safe',
  }
}

export type RefreshTrigger = 'app-open' | 'session-end' | 'background'

/** True when the snapshot should be rewritten (rule 3). */
export function refreshDue(lastWriteMs: number, nowMs: number, trigger: RefreshTrigger): boolean {
  if (trigger === 'app-open' || trigger === 'session-end') return true
  return nowMs - lastWriteMs >= WIDGET_BACKGROUND_REFRESH_MS
}

/** The start button opens the app on the session screen (rule 5). */
export function widgetStartTarget(): { screen: 'session'; recommended: true } {
  return { screen: 'session', recommended: true }
}
