/**
 * GET /api/analytics/consistency?tzOffset=N&days=D — the day-by-day ledger
 * behind the streak, and the one place that says what each day was.
 *
 * The app keeps one streak row (`streaks`) fed by reviews, habit logs and focus
 * sessions, plus declared pauses (`streak_pauses`). Three different rule sets
 * have grown around those rows and none of them could be seen together: a
 * learner could declare a pause and still watch the number break, and no screen
 * could say which day a freeze covered. This route reads the records that
 * already exist and hands them to `buildStreakLedger` in core, which applies
 * the freeze, amulet, pause and rest-day rules in one walk.
 *
 * What it does NOT do: it never writes, never spends a freeze, and never
 * reports a day as activity that no record backs. Per-source ledgers are raw
 * (no freezes, no amulet) because those protections belong to the streak as a
 * whole; only the `combined` ledger and `reconciliation` use the stored
 * balance. When the stored number and the recorded days disagree, the payload
 * says so in `reconciliation` instead of picking one.
 *
 * `tzOffset` follows Date#getTimezoneOffset() (minutes to add to local time to
 * get UTC: -120 for UTC+2). A missing or invalid value means UTC, and one
 * offset covers the whole window, so a daylight saving change inside it can
 * move a boundary-hour review to the neighbouring day. Documented, not modelled.
 */
import { z } from 'zod'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { listPauses } from '@learning-hub/db/repos/time-prefs'
import { readStreakRow } from '@learning-hub/db/repos/streaks'
import { dayKey } from '@learning-hub/core/streaks'
import {
  buildStreakLedger,
  reconcileStreak,
  shiftDay,
  streakLine,
  type LedgerPause,
} from '@learning-hub/core/goals/streak-rules'
import { readQuery, tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { seatLearner } from '@/server/seat-scope'
import { writeScope } from '@/server/write-scope'
import { notUndoneReview } from '@learning-hub/db/repos/cards'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

/** Days the ledger covers by default: a quarter, long enough to show a run. */
export const CONSISTENCY_WINDOW_DAYS = 91

const querySchema = z.object({
  days: z.coerce.number().int().min(7).max(365).optional(),
})

/** A day counts as a review day when at least one review was not undone. */
function reviewDays(from: string, localMod: string): string[] {
  const rows = db.all<{ day: string }>(
    sql`SELECT DISTINCT date(reviewed_at, ${localMod}) AS day
        FROM revlog
        WHERE reviewed_at >= ${from}
          AND ${notUndoneReview(sql`revlog.id`)}`,
  )
  return rows.map((r) => r.day).filter((d): d is string => typeof d === 'string')
}

/** Focus days come from the record's own frozen local date, never re-derived. */
function focusDays(from: string, workspaceId: string | null): string[] {
  // The caller's records only (#5493): a day counts as a focus day because this workspace studied,
  // not because another one did. The review and habit reads in this file are a separate family and
  // are not scoped here.
  const scope =
    workspaceId === null ? sql`workspace_id IS NULL` : sql`workspace_id = ${workspaceId}`
  const rows = db.all<{ day: string }>(
    sql`SELECT DISTINCT local_date AS day
        FROM focus_session_records
        WHERE deleted_at IS NULL AND ${scope} AND local_date >= ${from}`,
  )
  return rows.map((r) => r.day).filter((d): d is string => typeof d === 'string')
}

/** Habit days are the logged dates; a habit log is a completed habit. */
function habitDays(from: string): string[] {
  const rows = db.all<{ day: string }>(
    sql`SELECT DISTINCT date AS day FROM habit_logs WHERE date >= ${from}`,
  )
  return rows.map((r) => r.day).filter((d): d is string => typeof d === 'string')
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  const tz = tzOffsetFromQuery(req)
  const windowDays = q.days ?? CONSISTENCY_WINDOW_DAYS
  const today = dayKey(new Date(), tz)
  const from = shiftDay(today, -(windowDays - 1))
  // SQLite date() modifier that turns a UTC timestamp into the local day.
  const localMod = `${tz <= 0 ? '+' : '-'}${Math.abs(tz)} minutes`

  // The caller's own row (#8396), not whichever row came first: a member's ledger used to describe
  // the owner's run while every day underneath it was the member's own.
  const row = readStreakRow(seatLearner(principal).learnerId, db)
  const record = {
    current: row?.current ?? 0,
    best: row?.best ?? 0,
    lastActiveDate: row?.lastActiveDate ?? null,
    freezes: row?.freezes ?? 0,
    weekendAmulet: Boolean(row?.weekendAmulet),
  }

  // A habit pause is scoped to that habit; the streak as a whole only sees the
  // pauses that were not tied to one habit.
  const pauses: LedgerPause[] = listPauses()
    .filter((p) => p.habitId === null)
    .map((p) => ({ start: p.startDate, end: p.endDate }))

  const reviews = reviewDays(from, localMod)
  const focus = focusDays(from, writeScope(principal).workspaceId)
  const habits = habitDays(from)
  const combined = [...new Set([...reviews, ...focus, ...habits])]

  const raw = (days: string[]) =>
    buildStreakLedger(days, { today, windowDays, freezes: 0, weekendAmulet: false, pauses })
  const ledger = buildStreakLedger(combined, {
    today,
    windowDays,
    freezes: record.freezes,
    weekendAmulet: record.weekendAmulet,
    pauses,
  })

  return Response.json({
    ok: true,
    today,
    window: { days: windowDays, from, to: today },
    sources: [
      { id: 'reviews', activeDays: reviews.length, ledger: raw(reviews) },
      { id: 'focus', activeDays: focus.length, ledger: raw(focus) },
      { id: 'habits', activeDays: habits.length, ledger: raw(habits) },
    ],
    combined: {
      activeDays: combined.length,
      ledger,
      line: streakLine(ledger, today),
    },
    recorded: record,
    reconciliation: reconcileStreak(
      { current: record.current, lastActiveDate: record.lastActiveDate },
      ledger,
      today,
    ),
    pauses,
  })
})
