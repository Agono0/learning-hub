/**
 * Limits on the capture address (spec 17.04, EML-004).
 *
 * 200 messages and 200 MB a day per account, 20 messages an hour per sender. Mail over a limit is
 * held rather than bounced, so nothing is lost to a busy day, and the person sees a held count. The
 * day resets at local midnight, not UTC, because a limit that resets at 2 AM local is a surprise.
 */

export const MAIL_DAILY_MESSAGES = 200
export const MAIL_DAILY_BYTES = 200 * 1024 * 1024
export const MAIL_HOURLY_PER_SENDER = 20

export interface MailUsage {
  messagesToday: number
  bytesToday: number
  senderMessagesThisHour: number
}

export type MailLimitDecision =
  | { kind: 'accept' }
  | { kind: 'hold'; reason: 'daily-messages' | 'daily-bytes' | 'sender-hourly'; held: true }

/** Over any limit the message is held, not bounced (rule 2). */
export function mailLimit(usage: MailUsage, byteSize: number): MailLimitDecision {
  if (usage.messagesToday >= MAIL_DAILY_MESSAGES)
    return { kind: 'hold', reason: 'daily-messages', held: true }
  if (usage.bytesToday + byteSize > MAIL_DAILY_BYTES)
    return { kind: 'hold', reason: 'daily-bytes', held: true }
  if (usage.senderMessagesThisHour >= MAIL_HOURLY_PER_SENDER) {
    return { kind: 'hold', reason: 'sender-hourly', held: true }
  }
  return { kind: 'accept' }
}

/** Settings show the limits with the current day usage (rule 3). */
export function usageLine(usage: MailUsage): {
  messages: { used: number; limit: number }
  megabytes: { used: number; limit: number }
  template: 'capture.mail.usage'
} {
  return {
    messages: { used: usage.messagesToday, limit: MAIL_DAILY_MESSAGES },
    megabytes: {
      used: Math.round((usage.bytesToday / (1024 * 1024)) * 10) / 10,
      limit: Math.round(MAIL_DAILY_BYTES / (1024 * 1024)),
    },
    template: 'capture.mail.usage',
  }
}

/** The sender is on the list as an address or through its domain (compared without case). */
function onAllowList(sender: string, allow: string[]): boolean {
  const from = sender.trim().toLowerCase()
  const at = from.lastIndexOf('@')
  const domain = at < 0 ? '' : from.slice(at + 1)
  return allow.some((entry) => {
    const rule = entry.trim().toLowerCase().replace(/^@/, '')
    return rule === from || (domain !== '' && !rule.includes('@') && rule === domain)
  })
}

/** A limit hit by an allow-listed sender notifies the person once a day (rule 4). */
export function allowListNotice(
  sender: string,
  allow: string[],
  lastNotifiedAt: number | null,
  now: number,
): { notify: boolean; reason: string | null } {
  if (!onAllowList(sender, allow)) return { notify: false, reason: null }
  const DAY = 24 * 60 * 60 * 1000
  if (lastNotifiedAt !== null && now - lastNotifiedAt < DAY) return { notify: false, reason: null }
  return { notify: true, reason: 'capture.mail.allowListLimit' }
}

/** Limits reset at local midnight (rule 5). */
export function resetAtLocalMidnight(now: number, offsetMinutes: number): number {
  const local = now + offsetMinutes * 60 * 1000
  const day = 24 * 60 * 60 * 1000
  const startOfLocalDay = Math.floor(local / day) * day
  return startOfLocalDay + day - offsetMinutes * 60 * 1000
}

/** The held count the person sees, so a held message is never invisible (rule 2). */
export function heldCount(held: { releasedAt: number | null }[]): {
  count: number
  template: 'capture.mail.held'
} {
  return {
    count: held.filter((item) => item.releasedAt === null).length,
    template: 'capture.mail.held',
  }
}
