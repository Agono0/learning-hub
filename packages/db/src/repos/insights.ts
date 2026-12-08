/**
 * Learning insights repository — the daily series behind the cross-metric
 * correlations in `packages/core/src/insights.ts`.
 *
 * These are the same queries the web handler for `GET /api/insights` runs, kept
 * in one place so the page, the MCP tool and any later surface report the same
 * numbers for the same days. The math stays pure in core; this file only reads.
 */
import { sql } from 'drizzle-orm'
import { notUndoneReview } from './cards'
import { dayKey } from '@learning-hub/core/streaks'
import { type DailyMetric, type InsightInput } from '@learning-hub/core/insights'
import { getDb, type LearningHubDB } from '../client'

/** How many local days the series covers. */
export const INSIGHTS_WINDOW_DAYS = 60

/**
 * A day's retention is only reported when at least this many mature reviews
 * (revlog state >= 2) happened that day. Product choice, not derived from data:
 * with fewer, one lapse swings the ratio too far.
 */
export const MIN_MATURE_REVIEWS_PER_DAY = 5

export interface InsightSeriesOptions {
  /** Date#getTimezoneOffset() minutes (-120 for UTC+2). Missing or invalid means UTC. */
  tzOffset?: number
  /** Days to cover, newest day last. Defaults to INSIGHTS_WINDOW_DAYS. */
  windowDays?: number
  /** "Now", for tests. Defaults to the current time. */
  now?: Date
  /**
   * The workspace whose focus records the series may read (#5493). Omitted or null is the install's
   * own records, which is what the CLI and MCP hosts act for and what a single-device install holds.
   */
  workspaceId?: string | null
  db?: LearningHubDB
}

/**
 * Builds the seven daily series (sleep, sleep quality, exercise, mood, focus
 * minutes, reviews, retention) over the window, one entry per local day and
 * null where nothing was logged. Alignment and correlation are the caller's
 * job — this never fills a gap with an estimate.
 */
export function loadInsightInput(options: InsightSeriesOptions = {}): InsightInput {
  const db = options.db ?? getDb()
  const windowDays = options.windowDays ?? INSIGHTS_WINDOW_DAYS
  const tzOffset = options.tzOffset ?? 0
  const today = options.now ?? new Date()
  const dayMs = 24 * 60 * 60 * 1000
  const fromDate = dayKey(new Date(today.getTime() - (windowDays - 1) * dayMs), tzOffset)
  // SQLite date() modifier that turns a UTC timestamp into the local day.
  const localMod = `${tzOffset <= 0 ? '+' : '-'}${Math.abs(tzOffset)} minutes`
  // Query a little wider than the axis; the axis map ignores extra days.
  const reviewCutoff = new Date(today.getTime() - (windowDays + 2) * dayMs).toISOString()

  const physio = db.all<{
    date: string
    sleepHours: number | null
    sleepQuality: number | null
    exerciseMinutes: number | null
  }>(
    sql`SELECT date, sleep_hours AS sleepHours, sleep_quality AS sleepQuality, exercise_minutes AS exerciseMinutes
        FROM physio_log WHERE date >= ${fromDate} ORDER BY date`,
  )

  const moods = db.all<{ date: string; mood: number | null }>(
    sql`SELECT date, mood FROM journal_entries WHERE date >= ${fromDate} AND mood IS NOT NULL ORDER BY date`,
  )

  // Study focus time: focused seconds on non-deleted records, by their frozen
  // local date. No planned-minutes substitution for an abandoned session. Only the caller's
  // workspace's records (#5493): a series that added another workspace's study time would correlate
  // somebody else's work with this person's sleep.
  const workspaceId = options.workspaceId ?? null
  const focusScope =
    workspaceId === null ? sql`workspace_id IS NULL` : sql`workspace_id = ${workspaceId}`
  const focus = db.all<{ day: string; minutes: number }>(
    sql`SELECT local_date AS day, sum(focused_seconds) / 60.0 AS minutes
        FROM focus_session_records
        WHERE deleted_at IS NULL AND ${focusScope} AND local_date >= ${fromDate} GROUP BY local_date`,
  )

  // Reviews by local day. Undone reviews are excluded. Retention uses mature
  // reviews only (state >= 2, the state before the review).
  const reviews = db.all<{
    day: string
    reviews: number
    mature: number
    matureCorrect: number
  }>(
    sql`SELECT date(reviewed_at, ${localMod}) AS day,
               count(*) AS reviews,
               sum(CASE WHEN state >= 2 THEN 1 ELSE 0 END) AS mature,
               sum(CASE WHEN state >= 2 AND rating > 1 THEN 1 ELSE 0 END) AS matureCorrect
        FROM revlog
        WHERE reviewed_at >= ${reviewCutoff}
          AND ${notUndoneReview(sql`revlog.id`)}
        GROUP BY day`,
  )

  const dates: string[] = []
  for (let i = windowDays - 1; i >= 0; i--) {
    dates.push(dayKey(new Date(today.getTime() - i * dayMs), tzOffset))
  }

  const physioMap = new Map(physio.map((r) => [r.date, r]))
  const moodMap = new Map(moods.map((r) => [r.date, r.mood]))
  const focusMap = new Map(focus.map((r) => [r.day, r.minutes]))
  const reviewMap = new Map(reviews.map((r) => [r.day, r]))

  const series = (pick: (date: string) => number | null): DailyMetric[] =>
    dates.map((date) => ({ date, value: pick(date) }))

  return {
    sleep: series((d) => physioMap.get(d)?.sleepHours ?? null),
    sleepQuality: series((d) => physioMap.get(d)?.sleepQuality ?? null),
    exercise: series((d) => physioMap.get(d)?.exerciseMinutes ?? null),
    mood: series((d) => moodMap.get(d) ?? null),
    focusMinutes: series((d) => focusMap.get(d) ?? null),
    reviews: series((d) => reviewMap.get(d)?.reviews ?? null),
    retention: series((d) => {
      const r = reviewMap.get(d)
      return r && r.mature >= MIN_MATURE_REVIEWS_PER_DAY ? r.matureCorrect / r.mature : null
    }),
  }
}
