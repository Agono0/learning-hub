import { and, eq, gte, isNull, lte, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { habitLogs, journalEntries } from '@learning-hub/db/schema/05-human-systems'
import { focusSessions } from '@learning-hub/db/schema/08-addiction-helper'
import { dayKey } from '@learning-hub/core/streaks'
import { aggregateWeek, type DailyReviewsRow, type XpDailyRow } from '@learning-hub/core/journal'
import { mondayOf, resolveWeekStart } from '@learning-hub/core/journal/week-start'
import { tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { ownerSeat } from '@/server/seat-scope'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

/** GET /api/journal/weekly?weekStart=YYYY-MM-DD&tzOffset=N — the honest weekly review from real data. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const tz = tzOffsetFromQuery(req)
  const resolved = resolveWeekStart(url.searchParams.get('weekStart'), new Date(), tz)
  if (!resolved.ok) return Response.json({ error: resolved.error }, { status: 400 })
  const { weekStart } = resolved
  const weekEnd = dayKey(new Date(Date.parse(weekStart + 'T00:00:00Z') + 6 * 86_400_000))

  const dailyReviews = db.all<DailyReviewsRow>(
    sql`SELECT day, reviews, correct FROM v_daily_reviews WHERE day BETWEEN ${weekStart} AND ${weekEnd}`,
  )
  const xpDaily = db.all<XpDailyRow>(
    sql`SELECT day, xp FROM v_xp_daily WHERE day BETWEEN ${weekStart} AND ${weekEnd}`,
  )
  const focus = db
    .select({
      startedAt: focusSessions.startedAt,
      actualMinutes: focusSessions.actualMinutes,
      completed: focusSessions.completed,
    })
    .from(focusSessions)
    // The week's own blocks (#8236): the dates alone summed every person's minutes into the
    // caller's review. The rule is `focus/[id]`'s - a block belongs to the actor who started it.
    .where(
      and(
        eq(focusSessions.actorId, principal.actorId),
        gte(focusSessions.startedAt, weekStart),
        lte(focusSessions.startedAt, weekEnd + 'T23:59:59'),
      ),
    )
    .all()
  // The caller's own ticks (#8244). Before 808 this counted every habit tick in the install, so the
  // weekly review reported other people's habits as this person's streak.
  const seat = ownerSeat(principal)
  const habitLogRows = db
    .select({ date: habitLogs.date })
    .from(habitLogs)
    .where(
      and(
        gte(habitLogs.date, weekStart),
        lte(habitLogs.date, weekEnd),
        seat.includeUnowned
          ? or(eq(habitLogs.actorId, seat.actorId), isNull(habitLogs.actorId))
          : eq(habitLogs.actorId, seat.actorId),
      ),
    )
    .all()
  // The week's entries for the caller only (#7736). Before the owner column this read every person's
  // journal for the week, which is the hole the issue records.
  const entries = db
    .select({ date: journalEntries.date, mood: journalEntries.mood })
    .from(journalEntries)
    .where(
      and(
        gte(journalEntries.date, weekStart),
        lte(journalEntries.date, weekEnd),
        eq(journalEntries.userId, worldUserId(principal)),
      ),
    )
    .all()

  const week = aggregateWeek(weekStart, {
    dailyReviews,
    xpDaily,
    focusSessions: focus,
    habitLogs: habitLogRows,
    journalEntries: entries,
  })

  return Response.json({
    ...week,
    weekEnd,
    isCurrentWeek: weekStart === mondayOf(new Date(), tz),
    requestedWeekStart: resolved.requested,
    snapped: resolved.snapped,
  })
})
