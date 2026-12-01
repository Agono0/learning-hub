/**
 * Once-a-day gate for the notification bell's opt-in reminder.
 *
 * The app shell mounts more than one bell (sidebar and phone bar), so two
 * instances can run the reminder effect in the same tick. The day is therefore
 * claimed in storage BEFORE the async delivery starts, and released if the
 * delivery fails, so a denied permission still does not use up the day.
 * Storage is shared per origin, so a second tab usually sees the claim too, but
 * this is not an atomic lock and gives no cross-tab guarantee.
 *
 * `planDailyReminder` is the other half: the bell's own switch is an opt-in, not a policy.
 * The OS reminder is a real delivery, so it also passes the same gate every other notification
 * passes (NTI-151): master switch, do-not-disturb, the channel's own switch, quiet hours, the
 * channel's allowed hours and the daily cap. The bell shows the gate's reason instead of
 * buzzing silently, so a suppressed reminder is never mistaken for a broken one.
 */
import {
  evaluateDelivery,
  type DeliveryDecision,
  type NotificationChannelId,
  type NotificationPrefs,
} from '@learning-hub/core/notification-center'

export const LAST_FIRE_KEY = 'lh-reminders-last-fire'

type ReminderStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/**
 * Days claimed in this tab's process (NTI-104). Two bells are mounted in the same page
 * and can both reach the effect in the same tick, and a browser can hand out a storage
 * object that throws (private mode) or that another instance cannot see. The in-process
 * set makes the claim idempotent for the page itself; storage stays the cross-tab record.
 */
const claimedInProcess = new Set<string>()

/** True when this caller may deliver today's reminder; false when the day is already claimed. */
export function claimDailyReminder(storage: ReminderStorage, day: string): boolean {
  if (claimedInProcess.has(day)) return false
  let stored: string | null = null
  try {
    stored = storage.getItem(LAST_FIRE_KEY)
  } catch {
    stored = null
  }
  claimedInProcess.add(day)
  if (stored === day) return false
  try {
    storage.setItem(LAST_FIRE_KEY, day)
  } catch {
    // storage unavailable: the in-process claim above still holds for this page
  }
  return true
}

/** Give the day back after a failed delivery. Leaves another day's claim alone. */
export function releaseDailyReminder(storage: ReminderStorage, day: string): void {
  claimedInProcess.delete(day)
  try {
    if (storage.getItem(LAST_FIRE_KEY) === day) storage.removeItem(LAST_FIRE_KEY)
  } catch {
    // storage unavailable: nothing to release
  }
}

/** Test seam: forget every in-process claim, as a fresh page load would. */
export function resetDailyReminderClaims(): void {
  claimedInProcess.clear()
}

/** Why the reminder did or did not go out: the gate's own reasons plus the local opt-in. */
export type ReminderReason = DeliveryDecision | 'opted_out'

export interface ReminderPlan {
  send: boolean
  reason: ReminderReason
}

/**
 * Decide whether the bell may fire today's OS reminder.
 *
 * `optIn` is the bell's own switch (a device-level choice, kept in localStorage). Everything
 * after it is the shared delivery policy, so turning notifications off in settings, quiet
 * hours and the daily cap all silence the reminder without touching this switch.
 */
export function planDailyReminder(input: {
  optIn: boolean
  channel: NotificationChannelId
  prefs: NotificationPrefs
  now?: Date | string
  deliveredToday?: number
}): ReminderPlan {
  if (!input.optIn) return { send: false, reason: 'opted_out' }
  const decision = evaluateDelivery(input.channel, input.prefs, {
    now: input.now ?? new Date(),
    deliveredToday: input.deliveredToday ?? 0,
  })
  return { send: decision === 'deliver', reason: decision }
}
