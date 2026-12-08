/**
 * GET /api/planner/export.ics?zone=<IANA>&from=YYYY-MM-DD&to=YYYY-MM-DD[&preview=1] (spec 19.8 PLN-170).
 *
 * The plan as one iCalendar file the learner owns: the dated study blocks the planner stored
 * (`planned_blocks`, the rows the week view reads) and the exam dates, written by the pure builder in core
 * (`buildPlanIcs`). Nothing else is read: no session record, card answer, note or exam-day checklist reaches
 * the builder, so none can be in the file. The file is built on request and never stored, in one request.
 *
 * - `zone` is the learner's planning zone (the client's `calendar.timezone`); a zone that does not exist is 400.
 * - `from` and `to` default to today through 365 days on, in that zone. A range that runs backwards is 400.
 * - `preview=1` answers with the counts and no file, so the dialog can say what would be written first.
 * - Over the 5000 event cap nothing is written: the answer is 413 with the day range that fits.
 * - Repeating blocks are not stored as series in this repo yet (no `series_exceptions` table), so the file
 *   carries dated blocks and exams only; the series writer is exercised through core and tested there.
 *
 * Access: requirePrincipal first. Exports are counted in the response headers, never logged with titles.
 */
import { and, isNull } from 'drizzle-orm'
import { z } from 'zod'
import { MAX_PLAN_EVENTS, buildPlanIcs, type PlanIcsItem } from '@learning-hub/core/planner/ics'
import { planDayAdd } from '@learning-hub/core/planner/plan-days'
import {
  dayKeyInZone,
  instantFromWall,
  isValidZone,
  wallClockInZone,
} from '@learning-hub/core/time-prefs/zone'
import { db } from '@/lib/db'
import { listPlannedBlocks } from '@learning-hub/db/repos/planned-blocks'
import { examDates } from '@learning-hub/db/schema/04-curriculum'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { blockSeat } from '@/server/seat-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'a day key (YYYY-MM-DD)')
const querySchema = z.object({
  zone: z.string().min(1).max(64),
  from: day.optional(),
  to: day.optional(),
  preview: z.enum(['1', 'true']).optional(),
})

/** How many days ahead of today the default range reaches. */
const DEFAULT_DAYS = 365

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  if (!isValidZone(q.zone)) throw new ApiError(400, 'zone is not a time zone this app knows')
  const now = new Date()
  const from = q.from ?? dayKeyInZone(now, q.zone)
  const to = q.to ?? planDayAdd(from, DEFAULT_DAYS)

  const items: PlanIcsItem[] = listPlannedBlocks(
    { from, to },
    { scope: writeScope(principal), seat: blockSeat(principal) },
  ).map((b) => ({
    id: b.id,
    kind: 'block',
    title: b.label,
    day: b.date,
    startMinute: b.startMinute,
    minutes: b.minutes,
  }))

  const exams = db
    .select()
    .from(examDates)
    .where(and(isNull(examDates.archivedAt)))
    .limit(500)
    .all()
  for (const e of exams) {
    const examDay = e.date.slice(0, 10)
    const clock = e.time ? /^(\d{2}):(\d{2})$/.exec(e.time) : null
    if (!clock) {
      items.push({
        id: e.id,
        kind: 'exam',
        title: e.title,
        day: examDay,
        startMinute: null,
        minutes: null,
      })
      continue
    }
    // The sitting's own zone decides the instant; the planning zone decides the day it is written on.
    const sitting = e.zoneId && isValidZone(e.zoneId) ? e.zoneId : q.zone
    const [y, mo, d] = examDay.split('-').map(Number)
    const at = instantFromWall(sitting, y, mo, d, Number(clock[1]), Number(clock[2]))
    const w = wallClockInZone(at, q.zone)
    items.push({
      id: e.id,
      kind: 'exam',
      title: e.title,
      day: `${String(w.year).padStart(4, '0')}-${String(w.month).padStart(2, '0')}-${String(w.day).padStart(2, '0')}`,
      startMinute: w.hour * 60 + w.minute,
      minutes: 60,
    })
  }

  const built = buildPlanIcs({ items, zone: q.zone, from, to, now })
  if (!built.ok) {
    if (built.reason !== 'over_cap') {
      throw new ApiError(
        400,
        built.reason === 'bad_zone'
          ? 'zone is not a time zone this app knows'
          : 'from must not be after to',
      )
    }
    // Over the cap a preview still answers 200 with what it counted and the range that fits: the card
    // offers that range instead of showing a failure, and only the file request is refused.
    if (q.preview) {
      return Response.json(
        {
          ok: true,
          overCap: true,
          total: built.total,
          cap: built.cap,
          suggestedRange: built.suggestedRange,
          from,
          to,
          zone: q.zone,
        },
        { headers: { 'cache-control': 'no-store' } },
      )
    }
    return Response.json(
      {
        ok: false,
        code: 'over_cap',
        total: built.total,
        cap: built.cap,
        suggestedRange: built.suggestedRange,
      },
      { status: 413, headers: { 'cache-control': 'no-store' } },
    )
  }

  if (q.preview) {
    return Response.json(
      {
        ok: true,
        events: built.events,
        skipped: built.skipped,
        from,
        to,
        cap: MAX_PLAN_EVENTS,
        zone: q.zone,
      },
      { headers: { 'cache-control': 'no-store' } },
    )
  }
  return new Response(built.text, {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': 'attachment; filename="learning-hub-plan.ics"',
      'cache-control': 'no-store',
      'x-plan-events': String(built.events),
      'x-plan-skipped': `${built.skipped.untimed},${built.skipped.invalid},${built.skipped.outOfRange}`,
    },
  })
})
