/**
 * GET /api/insights?tzOffset=-120 — cross-metric learning correlations over the
 * last 60 days: sleep, exercise, mood and focus joined against daily review
 * outcomes. Rows come from physio_log, journal_entries, focus_session_records
 * and revlog; this handler only aligns them by local day and hands the pure
 * math to packages/core/src/insights.ts.
 *
 * `tzOffset` follows Date#getTimezoneOffset() (minutes to add to local time to
 * get UTC, -120 for UTC+2). A missing or invalid value means UTC. One offset
 * is applied to all 60 days, so a daylight saving change inside the window
 * can move a boundary-hour review onto the neighbouring day. That limit is
 * accepted and documented here rather than modelled.
 */
import { sql } from 'drizzle-orm'
import { computeLearningInsights, dayKey, type DailyMetric } from '@learning-hub/core'
import { db } from '@/lib/db'
import { requirePrincipal } from '@/lib/auth'
import { tzOffsetFromQuery, withRoute } from '@/lib/api'

const WINDOW_DAYS = 60

/**
 * A day's retention is only reported when at least this many mature reviews
 * (revlog state >= 2) happened that day. Product choice, not derived from
 * data: with fewer, one lapse swings the ratio too far.
 */
export const MIN_MATURE_REVIEWS_PER_DAY = 5

export const GET = withRoute(async (req: Request) => {
  // Personal logs: the owner is the verified session's actor, never a query field. A scoped API key
  // holds `insights.read` only if its scopes name it.
  requirePrincipal(req, { capability: 'insights.read' })
  const tzOffset = tzOffsetFromQuery(req)
  const today = new Date()
  const dayMs = 24 * 60 * 60 * 1000
  const fromDate = dayKey(new Date(today.getTime() - (WINDOW_DAYS - 1) * dayMs), tzOffset)
  // SQLite date() modifier that turns a UTC timestamp into the local day.
  const localMod = `${tzOffset <= 0 ? '+' : '-'}${Math.abs(tzOffset)} minutes`
  // Query a little wider than the axis; the axis map ignores extra days.
  const reviewCutoff = new Date(today.getTime() - (WINDOW_DAYS + 2) * dayMs).toISOString()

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
  // local date. No planned-minutes substitution.
  const focus = db.all<{ day: string; minutes: number }>(
    sql`SELECT local_date AS day, sum(focused_seconds) / 60.0 AS minutes
        FROM focus_session_records
        WHERE deleted_at IS NULL AND local_date >= ${fromDate} GROUP BY local_date`,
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
          AND NOT EXISTS (SELECT 1 FROM revlog_undos u WHERE u.revlog_id = revlog.id)
        GROUP BY day`,
  )

  // Build continuous date axes (null where nothing logged — the math pairs
  // only days where BOTH sides exist).
  const dates: string[] = []
  for (let i = WINDOW_DAYS - 1; i >= 0; i--) {
    dates.push(dayKey(new Date(today.getTime() - i * dayMs), tzOffset))
  }
  const byDate =
    <T extends { date: string }>(rows: T[]) =>
    (pick: (r: T) => number | null): Map<string, number | null> =>
      new Map(rows.map((r) => [r.date, pick(r)]))

  const physioMap = new Map(physio.map((r) => [r.date, r]))
  const moodMap = byDate(moods)((r) => r.mood)
  const focusMap = new Map(focus.map((r) => [r.day, r.minutes]))
  const reviewMap = new Map(reviews.map((r) => [r.day, r]))

  const series = (pick: (date: string) => number | null): DailyMetric[] =>
    dates.map((date) => ({ date, value: pick(date) }))

  const report = computeLearningInsights({
    sleep: series((d) => physioMap.get(d)?.sleepHours ?? null),
    sleepQuality: series((d) => physioMap.get(d)?.sleepQuality ?? null),
    exercise: series((d) => physioMap.get(d)?.exerciseMinutes ?? null),
    mood: series((d) => (moodMap.has(d) ? (moodMap.get(d) ?? null) : null)),
    focusMinutes: series((d) => focusMap.get(d) ?? null),
    reviews: series((d) => reviewMap.get(d)?.reviews ?? null),
    retention: series((d) => {
      const r = reviewMap.get(d)
      return r && r.mature >= MIN_MATURE_REVIEWS_PER_DAY ? r.matureCorrect / r.mature : null
    }),
  })

  return Response.json({ ok: true, ...report })
})
