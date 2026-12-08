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
import { examDatesWorkspace } from '../_workspace'
import { reconcileRemindersForDate, routeId, type IdContext } from '../_shared'
import { upsertExamDateSchema } from '../schema'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

/** GET /api/exam-dates/[id]. */
export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const workspaceId = examDatesWorkspace(principal)
  const date = examDatesRepo.getExamDate(id, { workspaceId })
  if (!date) return Response.json({ error: 'Exam date not found' }, { status: 404 })
  return Response.json({ date })
})

/** PATCH /api/exam-dates/[id] { draft }. */
export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const { draft } = await readJson(req, upsertExamDateSchema)
  const violations = validateExamDate(draft)
  if (violations.length > 0) {
    return Response.json({ error: 'Invalid exam date', violations }, { status: 400 })
  }
  const workspaceId = examDatesWorkspace(principal)
  const date = examDatesRepo.updateExamDate(id, draft, { workspaceId })
  if (!date) return Response.json({ error: 'Exam date not found' }, { status: 404 })
  // Moving the date moves its pending reminders; settled ones stay as history (ARE-426 rule 4).
  const callerZone = new URL(req.url).searchParams.get('zone')
  reconcileRemindersForDate(date, Date.now(), callerZone ?? date.zoneId ?? 'UTC', workspaceId)
  return Response.json({ date })
})

/** DELETE /api/exam-dates/[id]. */
export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const workspaceId = examDatesWorkspace(principal)
  if (!examDatesRepo.getExamDate(id, { workspaceId })) {
    return Response.json({ error: 'Exam date not found' }, { status: 404 })
  }
  // A deleted exam's reminders are removed, never fired.
  examRemindersRepo.cancelExamRemindersForWorkspace(id, { workspaceId })
  examDatesRepo.deleteExamDate(id, { workspaceId })
  return Response.json({ deleted: true })
})
