/**
 * One exam date (spec 24/06 ARE-080).
 *
 * GET    /api/exam-dates/[id] - the date.
 * PATCH  /api/exam-dates/[id] - replace its editable fields.
 * DELETE /api/exam-dates/[id] - remove it. The editor asks once first when a
 *        prep plan points at the date (ARE-080 rule 4); by the time the
 *        request lands, the answer was yes.
 */
import * as examDatesRepo from '@learning-hub/db/repos/exam-dates'
import * as examRemindersRepo from '@learning-hub/db/repos/exam-reminders'
import { validateExamDate } from '@learning-hub/core/exam-dates'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { reconcileRemindersForDate, routeId, type IdContext } from '../_shared'
import { upsertExamDateSchema } from '../schema'

/** GET /api/exam-dates/[id]. */
export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.read' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const date = examDatesRepo.getExamDate(id)
  if (!date) return Response.json({ error: 'Exam date not found' }, { status: 404 })
  return Response.json({ date })
})

/** PATCH /api/exam-dates/[id] { draft }. */
export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const { draft } = await readJson(req, upsertExamDateSchema)
  const violations = validateExamDate(draft)
  if (violations.length > 0) {
    return Response.json({ error: 'Invalid exam date', violations }, { status: 400 })
  }
  const date = examDatesRepo.updateExamDate(id, draft)
  if (!date) return Response.json({ error: 'Exam date not found' }, { status: 404 })
  // Moving the date moves its pending reminders; settled ones stay as history (ARE-426 rule 4).
  const callerZone = new URL(req.url).searchParams.get('zone')
  reconcileRemindersForDate(date, Date.now(), callerZone ?? date.zoneId ?? 'UTC')
  return Response.json({ date })
})

/** DELETE /api/exam-dates/[id]. */
export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  if (!examDatesRepo.deleteExamDate(id)) {
    return Response.json({ error: 'Exam date not found' }, { status: 404 })
  }
  // A deleted exam's reminders are removed, never fired.
  examRemindersRepo.cancelExamRemindersFor(id)
  return Response.json({ deleted: true })
})
