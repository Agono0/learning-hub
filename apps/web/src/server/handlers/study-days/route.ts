/**
 * /api/study-days (spec 19.4, PLN-134 and PLN-135).
 *
 * GET  ?zone=<IANA>&dayStartHour=<0-23>   the study day ledger: one snapshot per study day from when planning
 *      started through today (planned, focus minutes done, reviews done) plus the close-out records.
 * POST { zone, dayStartHour, day, status?, promptId?, answer? }   persist the day (synced, migration 186). With
 *      no status it only stores the day's numbers; with `closed` or `skipped` it also records the close-out,
 *      once per day, for a finished day only.
 *
 * The UTC-day figure on /api/dashboard is wrong for a learner whose day does not start at UTC midnight, so the
 * focus minutes and reviews here are bucketed by the pure `totalsByStudyDay` rule in core in the caller's own
 * `calendar.timezone` and `calendar.day-start-hour` (same pattern as /api/curriculum/pace). The numbers are
 * always recomputed on the server; the client never sends minutes. A day the planner was never opened still
 * counts, because planned minutes fall back to the saved weekly template (core `buildLedger`). Days before
 * planning started are not invented. Nothing here moves a review date or edits the plan.
 */
import { and, eq, gte, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { getSavedStudyPlan } from '@learning-hub/db/repos/study-plan'
import { focusSessions } from '@learning-hub/db/schema/08-addiction-helper'
import type { StudyDayRow } from '@learning-hub/db/schema/49-template-builder-spec-49-migration-136'
import * as studyDaysRepo from '@learning-hub/db/repos/study-days'
import { notUndoneReview } from '@learning-hub/db/repos/cards'
import { addDayKeys, isValidZone } from '@learning-hub/core/planning-zones/index'
import { totalsByStudyDay, studyDayInZone } from '@learning-hub/core/planner/study-days'
import { buildLedger } from '@learning-hub/core/planner/day-ledger'
import { MAX_ANSWER_LENGTH } from '@learning-hub/core/planner/close-out'
import { revlog } from '@learning-hub/db/schema/01-content'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { inCallerWorkspace } from '@/server/deck-scope'
import { writeScope } from '@/server/write-scope'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const WINDOW_DAYS = 60

const zoneFields = {
  zone: z.string().min(1).max(64),
  dayStartHour: z.coerce.number().int().min(0).max(23).default(0),
}
const querySchema = z.object(zoneFields)
const postSchema = z.object({
  ...zoneFields,
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['closed', 'skipped']).optional(),
  promptId: z.string().min(1).max(64).optional(),
  answer: z.string().max(MAX_ANSWER_LENGTH).optional(),
})

/**
 * Build the ledger for the caller's zone from the work tables, the stored rows and the saved plan.
 *
 * `workspaceId` is the caller's (#7801): the focus minutes and the reviews this ledger counts are the
 * ones their workspace holds, not the install's. The rows that cannot be narrowed say why where they
 * are read.
 */
async function ledgerFor(
  zone: string,
  dayStartHour: number,
  workspaceId: string | null,
  userId: string,
) {
  const today = studyDayInZone(new Date(), zone, dayStartHour)
  const first = addDayKeys(today, -(WINDOW_DAYS - 1))
  // Read two extra UTC days before the window, then bucket exactly in the zone.
  const since = new Date(Date.parse(`${first}T00:00:00Z`) - 2 * 86_400_000).toISOString()

  const focusRows = await db
    .select({ at: focusSessions.startedAt, minutes: focusSessions.actualMinutes })
    .from(focusSessions)
    .where(
      and(
        gte(focusSessions.startedAt, since),
        eq(focusSessions.completed, true),
        inCallerWorkspace(focusSessions.workspaceId, workspaceId),
      ),
    )
  const reviewRows = (await db.all(sql`
    SELECT reviewed_at AS at FROM revlog
    WHERE reviewed_at >= ${since}
      AND ${inCallerWorkspace(revlog.workspaceId, workspaceId)}
      AND ${notUndoneReview(sql`revlog.id`)}
  `)) as { at: string }[]
  const focusByDay = totalsByStudyDay(
    focusRows.map((r) => ({ at: r.at, amount: Number(r.minutes ?? 0) })),
    zone,
    dayStartHour,
  )
  const reviewsByDay = totalsByStudyDay(
    reviewRows.map((r) => ({ at: r.at, amount: 1 })),
    zone,
    dayStartHour,
  )

  // The caller's own days (#787): `study_days` carries an owner now, and the day key is unique per
  // person rather than per install. A row written before the column has no owner and is shown to
  // nobody. The saved weekly template is one row per install by design, so there is nothing to scope
  // that one to.
  const stored: StudyDayRow[] = studyDaysRepo.listStudyDays(first, { userId })
  const saved = getSavedStudyPlan()
  const plan = saved?.plan as { blocks?: { day: number; minutes: number }[] } | undefined
  const plannedByWeekday = Array.from({ length: 7 }, (_, d) =>
    (plan?.blocks ?? []).filter((b) => b.day === d).reduce((a, b) => a + b.minutes, 0),
  )
  // Planning started when the plan was first saved or the first day row was written, whichever is earlier.
  const starts = [
    ...(saved ? [studyDayInZone(saved.createdAt, zone, dayStartHour)] : []),
    ...(stored[0] ? [stored[0].day] : []),
  ].sort()
  const trackingSince = starts[0] ?? today

  const ledger = buildLedger({
    trackingSince,
    today,
    stored,
    focusByDay,
    reviewsByDay,
    plannedByWeekday,
    restDay: saved?.restDay ?? null,
  })
  return { today, trackingSince, ...ledger }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const parsed = querySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams))
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? 'invalid query' },
      { status: 400 },
    )
  }
  const { zone, dayStartHour } = parsed.data
  if (!isValidZone(zone)) return Response.json({ error: 'unknown time zone' }, { status: 400 })
  const workspaceId = writeScope(principal).workspaceId
  return Response.json({
    zone,
    dayStartHour,
    ...(await ledgerFor(zone, dayStartHour, workspaceId, worldUserId(principal))),
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, postSchema)
  if (!isValidZone(body.zone)) return Response.json({ error: 'unknown time zone' }, { status: 400 })
  const userId = worldUserId(principal)
  const ledger = await ledgerFor(
    body.zone,
    body.dayStartHour,
    writeScope(principal).workspaceId,
    userId,
  )
  const snap = ledger.snapshots.find((s) => s.dayKey === body.day)
  if (!snap) return Response.json({ error: 'day is outside the tracked window' }, { status: 400 })
  if (body.status && body.day >= ledger.today) {
    return Response.json({ error: 'a study day closes only after it ends' }, { status: 400 })
  }
  const numbers = {
    day: snap.dayKey,
    plannedMinutes: snap.plannedMinutes,
    doneMinutes: snap.doneMinutes,
    reviewsDone: snap.reviewsDone,
  }
  if (!body.status) {
    studyDaysRepo.upsertDayNumbers(numbers, { userId })
    return Response.json({ ok: true, closed: false })
  }
  const { written } = studyDaysRepo.closeStudyDay(
    {
      ...numbers,
      status: body.status,
      promptId: body.promptId ?? 'none',
      answer: body.answer,
    },
    { userId },
  )
  return Response.json({ ok: true, closed: true, written })
})
