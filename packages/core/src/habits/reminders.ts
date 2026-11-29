/**
 * Habit reminder decisions (spec 08 file 04, AMB-302). Pure: the caller
 * passes the local clock and state and gets "send or drop, and why".
 * Reminders are never delayed into a burst: a reminder that falls in
 * quiet hours is dropped for the day.
 */

export interface QuietHours {
  /** Minutes from local midnight; may wrap past midnight (from > to). */
  fromMinutes: number
  toMinutes: number
}

export type NotificationPermission = 'granted' | 'denied' | 'default'

export type ReminderDecision =
  | { send: true }
  | {
      send: false
      reason:
        'no-cue' | 'complete' | 'paused' | 'quiet-hours' | 'already-sent' | 'permission-denied'
    }

/** Days before the app may ask for notification permission again (AMB-302 rule 3). */
export const PERMISSION_REASK_DAYS = 30

export function inQuietHours(minutes: number, quiet: QuietHours | null): boolean {
  if (!quiet || quiet.fromMinutes === quiet.toMinutes) return false
  return quiet.fromMinutes < quiet.toMinutes
    ? minutes >= quiet.fromMinutes && minutes < quiet.toMinutes
    : minutes >= quiet.fromMinutes || minutes < quiet.toMinutes
}

/**
 * One reminder per habit per day at the cue time (rule 1): skipped when
 * complete (or skipped/paused for the day, rule 5), dropped in quiet
 * hours (rule 2), never sent twice, and never sent without permission.
 */
export function decideReminder(input: {
  cueMinutes: number | null
  complete: boolean
  pausedToday: boolean
  quiet: QuietHours | null
  alreadySentToday: boolean
  permission: NotificationPermission
}): ReminderDecision {
  if (input.cueMinutes === null) return { send: false, reason: 'no-cue' }
  if (input.pausedToday) return { send: false, reason: 'paused' }
  if (input.complete) return { send: false, reason: 'complete' }
  if (input.alreadySentToday) return { send: false, reason: 'already-sent' }
  if (inQuietHours(input.cueMinutes, input.quiet)) return { send: false, reason: 'quiet-hours' }
  if (input.permission === 'denied') return { send: false, reason: 'permission-denied' }
  return { send: true }
}

/** True when the app may ask for permission again after a denial (rule 3). */
export function mayAskPermissionAgain(deniedAtMs: number | null, nowMs: number): boolean {
  if (deniedAtMs === null) return true
  return nowMs - deniedAtMs >= PERMISSION_REASK_DAYS * 86_400_000
}

/** Short, plain reminder text: the habit name only, the same in every locale (rule 6). */
export function reminderText(habitName: string): string {
  const name = habitName.trim().replace(/\s+/g, ' ')
  return name.length > 80 ? `${name.slice(0, 79)}…` : name
}
