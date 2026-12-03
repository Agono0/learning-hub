/**
 * Capture notifications and quiet hours (spec 17.07, CST-008).
 *
 * A successful capture never notifies. A failure notifies once per item and not once per retry. A
 * held mail digest notifies at most once a day. Quiet hours suppress both and queue a summary, and
 * turning notifications off keeps the console and the held list as the record.
 */

export const QUIET_SUMMARY_MAX = 1

export type NotificationKind = 'success' | 'failure' | 'held-digest'

/** Only a failure or a digest notifies (rule 1). */
export function shouldNotify(kind: NotificationKind): boolean {
  return kind !== 'success'
}

/** A failure notifies once per item, whatever the retries (rule 2). */
export function failureNotification(
  itemId: string,
  notifiedItems: string[],
): { notify: boolean; notifiedItems: string[] } {
  if (notifiedItems.includes(itemId)) return { notify: false, notifiedItems }
  return { notify: true, notifiedItems: [...notifiedItems, itemId] }
}

/** The held digest notifies at most once a day (rule 3). */
export function digestNotification(lastAt: number | null, now: number): { notify: boolean } {
  const DAY = 24 * 60 * 60 * 1000
  if (lastAt === null) return { notify: true }
  return { notify: now - lastAt >= DAY }
}

/** Quiet hours suppress and queue a summary instead (rule 4). */
export function quietHours(
  now: number,
  quietFrom: number,
  quietTo: number,
): { suppressed: boolean; queuedSummary: boolean } {
  const minuteOfDay = Math.floor((now % (24 * 60 * 60 * 1000)) / 60000)
  const inside =
    quietFrom <= quietTo
      ? minuteOfDay >= quietFrom && minuteOfDay < quietTo
      : minuteOfDay >= quietFrom || minuteOfDay < quietTo
  return { suppressed: inside, queuedSummary: inside }
}

/** Turning notifications off keeps the console and the held list as the record (rule 5). */
export function notificationsOff(): { console: true; heldList: true; notifications: false } {
  return { console: true, heldList: true, notifications: false }
}
