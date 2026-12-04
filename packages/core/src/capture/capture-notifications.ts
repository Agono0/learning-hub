/**
 * Capture notifications and quiet hours (spec 17.07, CST-008).
 *
 * A successful capture never notifies. A failure notifies once per item and not once per retry. A
 * held mail digest notifies at most once a day. Quiet hours suppress both and queue a summary, and
 * turning notifications off keeps the console and the held list as the record.
 *
 * One rule is not this module's to own: WHERE quiet hours are. The notification centre already has
 * them (`@learning-hub/core/notification-center`, channel `capture_waiting`), with do-not-disturb, the
 * channel switch, per-channel hours and the daily cap around them. So the centre wins: a capture
 * notice passes `evaluateDelivery` and `quietHours` below is the rule text, not a second clock. The
 * wiring lives in `apps/web/src/lib/capture-notify.ts`, which queues one summary while the centre
 * says quiet hours are on and sends it when they are over. The two agree because the centre decides
 * both; nothing here may drift into deciding again.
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

/** The wording the held notice uses for a hold reason (CAP-21): a short phrase, never mail content. */
export const HELD_NOTICE_REASON_KEYS = {
  'sender-hourly': 'capture.mail.holdShort.sender-hourly',
  'daily-messages': 'capture.mail.holdShort.daily-messages',
  'daily-bytes': 'capture.mail.holdShort.daily-bytes',
} as const

/**
 * Whether the client shows the held-mail notice now (CAP-21, EML-004 rule 4, rule 3 here).
 *
 * The server records `notifiedAt` when it decided a notice was due. The client shows it when that
 * time is newer than the last one it showed and the once-a-day digest gate allows it. Notifications
 * off, or nothing held, show nothing: the held count on the panel stays as the record.
 */
export function heldNoticeDue(input: {
  notifiedAt: number | null
  shownAt: number | null
  heldCount: number
  notificationsEnabled: boolean
  now: number
}): { show: boolean } {
  if (!input.notificationsEnabled || input.heldCount <= 0 || input.notifiedAt === null)
    return { show: false }
  if (input.shownAt !== null && input.notifiedAt <= input.shownAt) return { show: false }
  return { show: digestNotification(input.shownAt, input.now).notify }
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

/* ------------------------------------------------------------------ */
/* The summary quiet hours owe afterwards (rule 4, wired in CAP-24).   */
/* ------------------------------------------------------------------ */

/** What the queued summary holds: how many notices were held, and when the first one was. */
export interface QuietSummary {
  count: number
  since: number
}

/** Adds one held notice to the summary. One notice per capture, never one line per retry. */
export function queueQuietNotice(summary: QuietSummary | null, now: number): QuietSummary {
  if (summary === null || summary.count <= 0) return { count: 1, since: now }
  return { count: summary.count + 1, since: Math.min(summary.since, now) }
}

/**
 * Whether the held summary goes out on this pass: only when something is queued and the centre no
 * longer suppresses it. `suppressedNow` is the notification centre's own answer for right now, so a
 * device still inside quiet hours (or with notifications off) keeps waiting rather than dropping the
 * count on the floor.
 */
export function quietSummaryDue(
  summary: QuietSummary | null,
  suppressedNow: boolean,
): { send: boolean; count: number } {
  if (summary === null || summary.count <= 0) return { send: false, count: 0 }
  if (suppressedNow) return { send: false, count: summary.count }
  return { send: true, count: summary.count }
}
