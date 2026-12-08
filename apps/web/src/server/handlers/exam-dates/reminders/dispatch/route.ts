/**
 * /api/exam-dates/reminders/dispatch - the exam reminders whose moment came
 * (spec 24.13 ARE-158+, 24.53 ARE-426+).
 *
 * GET  answers with what is due right now. Nothing is written, so opening
 *      the dates screen twice cannot fire anything by itself.
 * POST delivers: every due row is decided through the notification-center
 *      gate (channel `exam_countdown`), written to the delivery ledger with
 *      the decision, and settled so it never fires twice. A row whose exam
 *      was deleted or archived is removed rather than fired (ARE-158 rule 4).
 *
 * There is no mail sender in this tree (24.07 B2): a delivered reminder is
 * the notification-center item and nothing else.
 */
import {
  countNotificationsOnDay,
  getNotificationPrefs,
  logNotification,
} from '@learning-hub/db/repos/notification-center'
import * as examDatesRepo from '@learning-hub/db/repos/exam-dates'
import * as examRemindersRepo from '@learning-hub/db/repos/exam-reminders'
import { evaluateDelivery } from '@learning-hub/core/notification-center'
import { buildDeepLink } from '@learning-hub/core/notification-center/gate'
import { reminderNotice } from '@learning-hub/core/exam-dates'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { examDatesWorkspace } from '../../_workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/** The due rows with their exam titles, for the preview and the delivery loop. */
function dueRows(nowMs: number, workspaceId: string | null) {
  return examRemindersRepo.listDueExamReminders(nowMs, { workspaceId }).map((row) => ({
    row,
    date: examDatesRepo.getExamDate(row.examDateId, { workspaceId }),
  }))
}

/** GET /api/exam-dates/reminders/dispatch - what would fire now, without firing it. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const workspaceId = examDatesWorkspace(principal)
  const nowMs = Date.now()
  return Response.json({
    due: dueRows(nowMs, workspaceId)
      .filter(({ date }) => date !== null && date.archivedAt === null)
      .map(({ row, date }) => ({
        id: row.id,
        examDateId: row.examDateId,
        examTitle: date!.title,
        kind: row.kind,
        dueAt: row.dueAt,
        daysLeft: row.daysLeft,
      })),
    generatedAt: new Date(nowMs).toISOString(),
  })
})

/** POST /api/exam-dates/reminders/dispatch - deliver everything due now. */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const workspaceId = examDatesWorkspace(principal)
  const now = new Date()
  const nowMs = now.getTime()
  const prefs = getNotificationPrefs()
  // The cap counts the server's own day, the same day the other dispatchers count.
  const dayStart = `${now.toISOString().slice(0, 10)}T00:00:00.000Z`
  const dayEnd = `${now.toISOString().slice(0, 10)}T23:59:59.999Z`
  let deliveredToday = countNotificationsOnDay(dayStart, dayEnd, 'deliver')
  const fired: { id: number; examDateId: number; decision: string }[] = []
  for (const { row, date } of dueRows(nowMs, workspaceId)) {
    // A deleted or archived exam's reminder is removed, never fired.
    if (!date || date.archivedAt !== null) {
      examRemindersRepo.cancelExamRemindersForWorkspace(row.examDateId, { workspaceId })
      continue
    }
    const decision = evaluateDelivery('exam_countdown', prefs, { now, deliveredToday })
    const notice = reminderNotice(
      { kind: row.kind, daysLeft: row.daysLeft, examTime: row.examTime, dueAt: row.dueAt },
      date.title,
    )
    logNotification({
      channel: 'exam_countdown',
      title: notice.title,
      body: notice.body,
      actionUrl: buildDeepLink('exam_countdown', row.examDateId),
      decision,
      createdAt: now.toISOString(),
    })
    examRemindersRepo.settleExamReminder(
      row.id,
      decision,
      decision === 'deliver' ? 'delivered' : 'suppressed',
      { workspaceId },
    )
    if (decision === 'deliver') deliveredToday += 1
    fired.push({ id: row.id, examDateId: row.examDateId, decision })
  }
  return Response.json({ fired, generatedAt: now.toISOString() })
})
