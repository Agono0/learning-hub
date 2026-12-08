/**
 * Route id plumbing for the exam date and academic calendar handlers. Same
 * shape as the exam profile handlers: `[id]` segments arrive as a promise of
 * params.
 */
import { planExamReminders, type ExamDate } from '@learning-hub/core/exam-dates'
import * as examRemindersRepo from '@learning-hub/db/repos/exam-reminders'

export type IdContext = { params: Promise<{ id: string }> }

/** The positive integer id of a route, or null when it is not one. */
export async function routeId(ctx: IdContext): Promise<number | null> {
  const id = Number((await ctx.params).id)
  return Number.isInteger(id) && id > 0 ? id : null
}

/**
 * Bring one exam date's pending reminder rows in line with its cadence
 * (spec 24.13 ARE-158, 24.53 ARE-426): creating the date plans the default
 * cadence's rows, moving the date moves the pending rows, and an archived
 * date plans nothing. Settled rows are history and are never touched.
 */
export function reconcileRemindersForDate(
  date: ExamDate,
  nowMs: number,
  readerZone: string,
  workspaceId: string | null,
): { created: number; moved: number; cancelled: number } {
  const settings = examRemindersRepo.getExamReminderSettings(date.id, { workspaceId })
  const desired = planExamReminders(
    {
      id: date.id,
      title: date.title,
      date: date.date,
      time: date.time,
      zoneId: date.zoneId,
      archivedAt: date.archivedAt,
    },
    settings,
    nowMs,
    readerZone,
  )
  return examRemindersRepo.reconcileExamReminders(
    {
      id: date.id,
      title: date.title,
      date: date.date,
      time: date.time,
      zoneId: date.zoneId,
      archivedAt: date.archivedAt,
    },
    desired,
    { now: new Date(nowMs), workspaceId },
  )
}
