/**
 * Once-a-day gate for the notification bell's opt-in reminder.
 *
 * The app shell mounts more than one bell (sidebar and phone bar), so two
 * instances can run the reminder effect in the same tick. The day is therefore
 * claimed in storage BEFORE the async delivery starts, and released if the
 * delivery fails, so a denied permission still does not use up the day.
 * Storage is shared per origin, so a second tab usually sees the claim too, but
 * this is not an atomic lock and gives no cross-tab guarantee.
 */
export const LAST_FIRE_KEY = 'lh-reminders-last-fire'

type ReminderStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** True when this caller may deliver today's reminder; false when the day is already claimed. */
export function claimDailyReminder(storage: ReminderStorage, day: string): boolean {
  if (storage.getItem(LAST_FIRE_KEY) === day) return false
  storage.setItem(LAST_FIRE_KEY, day)
  return true
}

/** Give the day back after a failed delivery. Leaves another day's claim alone. */
export function releaseDailyReminder(storage: ReminderStorage, day: string): void {
  if (storage.getItem(LAST_FIRE_KEY) === day) storage.removeItem(LAST_FIRE_KEY)
}
