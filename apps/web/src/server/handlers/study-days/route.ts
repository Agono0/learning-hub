/**
 * GET /api/study-days?zone=<IANA>&dayStartHour=<0-23>&days=<1-60>
 *
 * Per study day totals in the learner's planning zone: completed focus minutes and committed reviews (undone
 * reviews excluded). The UTC-day figure on /api/dashboard is wrong for a learner whose day does not start at
 * UTC midnight, so the planner close-out and catch-up read this instead. The caller sends its own
 * `calendar.timezone` and `calendar.day-start-hour` settings (same pattern as /api/curriculum/pace), the
 * rows are bucketed by the pure `totalsByStudyDay` rule in core, and every day in the window is returned,
 * with zeros for days with no work, so a missing day is a real zero and not an absent row. Read only.
 */
import { and, eq, gte, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db, focusSessions } from '@learning-hub/db'
import { addDayKeys, dayKeyInZone, isValidZone } from '@learning-hub/core/planning-zones/index'
import { totalsByStudyDay, studyDayInZone } from '@learning-hub/core/planner/study-days'
import { withRoute } from '@/lib/api'

const querySchema = z.object({
  zone: z.string().min(1).max(64),
  dayStartHour: z.coerce.number().int().min(0).max(23).default(0),
  days: z.coerce.number().int().min(1).max(60).default(14),
})

export const GET = withRoute(async (req: Request) => {
  const parsed = querySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams))
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? 'invalid query' },
      { status: 400 },
    )
  }
  const { zone, dayStartHour, days } = parsed.data
  if (!isValidZone(zone)) return Response.json({ error: 'unknown time zone' }, { status: 400 })

  const now = new Date()
  const today = studyDayInZone(now, zone, dayStartHour)
  const first = addDayKeys(today, -(days - 1))
  // Read one extra day each side of the window in UTC, then bucket exactly in the zone below.
  const since = new Date(Date.parse(`${first}T00:00:00Z`) - 2 * 86_400_000).toISOString()

  const focusRows = await db
    .select({ at: focusSessions.startedAt, minutes: focusSessions.actualMinutes })
    .from(focusSessions)
    .where(and(gte(focusSessions.startedAt, since), eq(focusSessions.completed, true)))
  const reviewRows = (await db.all(sql`
    SELECT reviewed_at AS at FROM revlog
    WHERE reviewed_at >= ${since}
      AND NOT EXISTS (SELECT 1 FROM revlog_undos u WHERE u.revlog_id = revlog.id)
  `)) as { at: string }[]

  const focus = totalsByStudyDay(
    focusRows.map((r) => ({ at: r.at, amount: Number(r.minutes ?? 0) })),
    zone,
    dayStartHour,
  )
  const reviews = totalsByStudyDay(
    reviewRows.map((r) => ({ at: r.at, amount: 1 })),
    zone,
    dayStartHour,
  )

  const out: { day: string; focusMinutes: number; reviews: number }[] = []
  for (let i = 0; i < days; i++) {
    const day = addDayKeys(first, i)
    out.push({ day, focusMinutes: Math.round(focus[day] ?? 0), reviews: reviews[day] ?? 0 })
  }
  return Response.json({
    zone,
    dayStartHour,
    today,
    days: out,
    calendarDay: dayKeyInZone(now, zone),
  })
})
