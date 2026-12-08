/**
 * The reminder cadence of one exam date (spec 24.13 ARE-158+, 24.53 ARE-426+).
 *
 * GET /api/exam-dates/[id]/reminders - the effective cadence (the stored row,
 *      or the default when none was saved) and the reminder rows as they
 *      stand: what will fire and when, and what already settled.
 * PUT /api/exam-dates/[id]/reminders { settings } - replace the cadence and
 *      reschedule cleanly: pending rows move, removed milestones are
 *      cancelled, settled rows stay as history (ARE-426 rule 4).
 */
import * as examDatesRepo from '@learning-hub/db/repos/exam-dates'
import * as examRemindersRepo from '@learning-hub/db/repos/exam-reminders'
import { validateReminderSettings, type ExamReminderSettings } from '@learning-hub/core/exam-dates'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { examDatesWorkspace } from '../../_workspace'
import { reconcileRemindersForDate, routeId, type IdContext } from '../../_shared'
import { upsertReminderSettingsSchema } from '../../schema'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/** GET /api/exam-dates/[id]/reminders. */
export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const workspaceId = examDatesWorkspace(principal)
  const date = examDatesRepo.getExamDate(id, { workspaceId })
  if (!date) return Response.json({ error: 'Exam date not found' }, { status: 404 })
  const settings = examRemindersRepo.getExamReminderSettings(id, { workspaceId })
  const rows = examRemindersRepo.listExamReminders(id, { workspaceId })
  return Response.json({
    settings,
    pending: rows.filter((row) => row.state === 'pending'),
    settled: rows.filter((row) => row.state !== 'pending'),
  })
})

/** PUT /api/exam-dates/[id]/reminders { settings }. */
export const PUT = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const workspaceId = examDatesWorkspace(principal)
  const date = examDatesRepo.getExamDate(id, { workspaceId })
  if (!date) return Response.json({ error: 'Exam date not found' }, { status: 404 })
  const { settings } = await readJson(req, upsertReminderSettingsSchema)
  const violations = validateReminderSettings(settings)
  if (violations.length > 0) {
    return Response.json({ error: 'Invalid reminder settings', violations }, { status: 400 })
  }
  examRemindersRepo.saveExamReminderSettings(id, settings as ExamReminderSettings, {
    workspaceId,
  })
  const callerZone = new URL(req.url).searchParams.get('zone')
  reconcileRemindersForDate(date, Date.now(), callerZone ?? date.zoneId ?? 'UTC', workspaceId)
  const rows = examRemindersRepo.listExamReminders(id, { workspaceId })
  return Response.json({
    settings,
    pending: rows.filter((row) => row.state === 'pending'),
    settled: rows.filter((row) => row.state !== 'pending'),
  })
})
