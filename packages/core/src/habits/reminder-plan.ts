/**
 * Which habit reminders are due right now (spec 08 file 04, AMB-302).
 *
 * Pure planner over `decideReminder`: for the local clock it returns the
 * habits to remind and, for the rest, why not. A reminder is only due in
 * the window right after its cue time (`REMINDER_WINDOW_MINUTES`); later
 * than that it is dropped for the day instead of arriving late or piling
 * up with others (rule 2). Delivery (OS notification, in-app toast) is the
 * caller's job; this never sends anything.
 */
import {
  decideReminder,
  reminderText,
  type NotificationPermission,
  type QuietHours,
} from './reminders'
import { isPaused, isScheduledOn } from './schedule'
import type { HabitEntry, HabitContext } from './streak'

/** How long after the cue time a reminder is still worth showing. */
export const REMINDER_WINDOW_MINUTES = 30

export interface HabitReminderCandidate {
  id: string
  name: string
  ctx: HabitContext
  entries: HabitEntry[]
  /** Reminder cue as minutes from local midnight, or null for none. */
  cueMinutes: number | null
}

export type DropReason =
  | 'not-scheduled'
  | 'too-early'
  | 'window-passed'
  | 'no-cue'
  | 'complete'
  | 'paused'
  | 'quiet-hours'
  | 'already-sent'
  | 'permission-denied'

export interface ReminderPlan {
  due: { id: string; text: string }[]
  dropped: { id: string; reason: DropReason }[]
}

export function planDueReminders(input: {
  candidates: HabitReminderCandidate[]
  /** Local date, YYYY-MM-DD. */
  today: string
  nowMinutes: number
  quiet: QuietHours | null
  sentToday: ReadonlySet<string>
  permission: NotificationPermission
}): ReminderPlan {
  const plan: ReminderPlan = { due: [], dropped: [] }
  for (const c of input.candidates) {
    const drop = (reason: DropReason) => plan.dropped.push({ id: c.id, reason })
    if (!isScheduledOn(c.ctx.schedule, input.today) && c.ctx.schedule.type !== 'timesPerWeek') {
      drop('not-scheduled')
      continue
    }
    if (c.cueMinutes === null) {
      drop('no-cue')
      continue
    }
    if (input.nowMinutes < c.cueMinutes) {
      drop('too-early')
      continue
    }
    if (input.nowMinutes > c.cueMinutes + REMINDER_WINDOW_MINUTES) {
      drop('window-passed')
      continue
    }
    // Done, repaired or skipped today all mean "no reminder" (rule 5).
    const complete = c.entries.some((e) => e.localDate === input.today)
    const decision = decideReminder({
      cueMinutes: c.cueMinutes,
      complete,
      pausedToday: isPaused(c.ctx.pause, input.today),
      quiet: input.quiet,
      alreadySentToday: input.sentToday.has(c.id),
      permission: input.permission,
    })
    if (decision.send) plan.due.push({ id: c.id, text: reminderText(c.name) })
    else drop(decision.reason)
  }
  return plan
}
