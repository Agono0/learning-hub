/**
 * The snapshot a home-screen widget paints.
 *
 * The widget cannot query the app's data. On Android the database is sqlite-wasm inside the
 * webview's OPFS, which a RemoteViews renderer has no way to read, and the widget is drawn while
 * the app is not running at all. So the app publishes a small flat snapshot to the shell whenever
 * it has fresh dashboard data, and the widget repaints that snapshot on its own schedule.
 *
 * Two rules are what separate an honest widget from the blank card:
 *
 *  - `unavailable` names the sections the dashboard could not read (the same `degraded` list the
 *    Today page receives). A section that failed is NOT zero: a learner with 0 due cards and a
 *    learner whose review count failed to load are in different situations, and only one of them
 *    should be told they are done. The widget prints a dash for those rows and says why.
 *  - a missing snapshot is not an empty one. `null` from the shell means "this widget has never
 *    synced", which the widget says in words rather than drawing an empty card.
 */

import type { AgendaItem } from '@learning-hub/core/agenda'
import type { WidgetContentId } from './widget-config'

/** The dashboard section names that arrive in `degraded`, mapped to the rows they feed. */
export const DEGRADED_SECTION = { due: 'reviews', streak: 'streak', next: 'agenda' } as const

/** Bumped when the snapshot's shape changes in a way the Android renderer must notice. */
export const WIDGET_SNAPSHOT_VERSION = 1

/** The agenda kinds a widget can point at. */
export type WidgetNextKind = 'exam' | 'review' | 'lesson' | 'focus' | 'quest' | 'journal'

/** The "next up" row: a kind the widget labels in the device language, plus any user text. */
export interface WidgetNextItem {
  kind: WidgetNextKind
  /**
   * The user's own words (a lesson or exam title) so the row can name the thing. `null` for the
   * kinds whose row text is app copy — the renderer supplies that in the device language instead,
   * which is what keeps an Arabic widget from printing an English sentence.
   */
  title: string | null
}

/** What the widget paints. Flat on purpose: it crosses a JSON bridge into SharedPreferences. */
export interface WidgetSnapshot {
  version: number
  /** ISO instant the app published this. The widget shows it when the data is not recent. */
  publishedAt: string
  dueCount: number
  reviewsToday: number
  reviewTarget: number
  streakCurrent: number
  streakBest: number
  xpToday: number
  xpTotal: number
  focusMinutesToday: number
  next: WidgetNextItem | null
  /** Sections the dashboard could not read. Empty when everything loaded. */
  unavailable: WidgetContentId[]
}

/**
 * The subset of `GET /api/dashboard` the snapshot is built from. Structural, so a test can build
 * one without the whole payload and a handler change that adds a field cannot break the widget.
 */
export interface WidgetSnapshotSource {
  dueCount: number
  reviewsToday?: number
  reviewTarget?: number
  streak?: { current: number; best: number } | null
  xpToday?: number
  xpTotal?: number
  focusMinutesToday?: number
  agenda?: readonly Pick<AgendaItem, 'kind' | 'title'>[]
  /** Section names the dashboard could not read (AGD-113). */
  degraded?: string[]
}

/** Non-negative whole number, or 0 — a count that reached the widget must never be `NaN` or -3. */
function count(value: unknown): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : 0
  return n < 0 ? 0 : n
}

/**
 * The agenda row a widget shows: the first one, because the agenda is already sorted by what to do
 * first (`packages/core/src/agenda.ts`). Only lesson and exam titles are the learner's own text;
 * every other kind's title is app copy in English, so it is dropped and the renderer supplies its
 * own localized label.
 */
export function pickWidgetNext(agenda: WidgetSnapshotSource['agenda']): WidgetNextItem | null {
  const first = agenda?.[0]
  if (!first) return null
  const kind = first.kind as WidgetNextKind
  const userText = kind === 'lesson' || kind === 'exam'
  const title = typeof first.title === 'string' && first.title.trim() !== '' ? first.title : null
  return { kind, title: userText ? title : null }
}

/**
 * Build the snapshot from dashboard data. Pure: `now` is passed in so the published instant is
 * testable, and nothing here reads the clock or the network.
 */
export function buildWidgetSnapshot(source: WidgetSnapshotSource, now: Date): WidgetSnapshot {
  const degraded = new Set(source.degraded ?? [])
  const unavailable: WidgetContentId[] = []
  if (degraded.has(DEGRADED_SECTION.due)) unavailable.push('due')
  if (degraded.has(DEGRADED_SECTION.streak)) unavailable.push('streak')
  if (degraded.has(DEGRADED_SECTION.next)) unavailable.push('next')
  return {
    version: WIDGET_SNAPSHOT_VERSION,
    publishedAt: now.toISOString(),
    dueCount: count(source.dueCount),
    reviewsToday: count(source.reviewsToday),
    reviewTarget: count(source.reviewTarget),
    streakCurrent: count(source.streak?.current),
    streakBest: count(source.streak?.best),
    xpToday: count(source.xpToday),
    xpTotal: count(source.xpTotal),
    focusMinutesToday: count(source.focusMinutesToday),
    next: pickWidgetNext(source.agenda),
    unavailable,
  }
}

/** True when this snapshot was built by a shape the renderer still understands. */
export function isWidgetSnapshot(value: unknown): value is WidgetSnapshot {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Partial<WidgetSnapshot>
  return (
    candidate.version === WIDGET_SNAPSHOT_VERSION &&
    typeof candidate.publishedAt === 'string' &&
    typeof candidate.dueCount === 'number'
  )
}
