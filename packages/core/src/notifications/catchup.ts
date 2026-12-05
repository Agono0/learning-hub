/**
 * @file catchup.ts
 * @description Catch-up and coalescing for missed reminders (REL-1603).
 *
 * When the app was closed or the device was off, the reminders that were missed do not all
 * arrive when it comes back. At most one catch-up notification is delivered per category per
 * local day, chosen as the most recent missed item; the rest are dropped with a recorded
 * reason. The day is the person's day, computed through `localDayBoundsIso`, so a device that
 * crosses a timezone does not get two catch-ups for one day.
 */
import {
  type NotificationCategory,
  NOTIFICATION_CATEGORIES,
  localDayBoundsIso,
} from '../notification-center'

/** A reminder that was due while the app could not deliver it. */
export interface MissedNotification {
  id: string
  category: NotificationCategory
  /** When the reminder was due, ISO. */
  scheduledAtIso: string
  title: string
}

/** Why a missed item did not become a catch-up. */
export type CatchupDropReason = 'stale' | 'coalesced' | 'cap'

export interface CatchupDelivery {
  item: MissedNotification
  /** The body states it is a summary, never pretending to be the original reminder (rule 7). */
  body: string
}

export interface CatchupDropped {
  item: MissedNotification
  reason: CatchupDropReason
}

export interface CatchupPlan {
  /** The local day the catch-ups count against, `YYYY-MM-DD`. */
  dayKey: string
  /** One per category that had a fresh item, ordered by category, not by time (rule 6). */
  deliveries: CatchupDelivery[]
  /** Every item that did not become a catch-up, with its reason (rule 4). */
  dropped: CatchupDropped[]
  /** `deliveredToday` plus the catch-ups, for the next cap check (rule 2). */
  deliveredTodayAfter: number
}

export interface CatchupOptions {
  /** The moment the app came back. */
  now: string | Date
  /** Minutes to ADD to local time to get UTC, `Date#getTimezoneOffset()` semantics. */
  offsetMinutes?: number
  /** OS deliveries already made today, from `DeliveryContext.deliveredToday`. */
  deliveredToday?: number
  /** The daily cap the catch-ups count against. */
  dailyCap: number
  /** How late a reminder may be and still be delivered (rule 3, proposal: 120 minutes). */
  staleWindowMinutes?: number
}

export const CATCHUP_STALE_WINDOW_MINUTES = 120

/**
 * How a catch-up reads. It says what it is, so a person is never told a summary is the
 * reminder itself.
 */
export function catchupBody(count: number, label: string): string {
  if (count <= 1) return `Missed while you were away: ${label}`
  return `Missed while you were away: ${label} and ${count - 1} more`
}

/**
 * Plans the catch-ups for one return. Pure: it reads the missed items and the cap, and
 * returns what to deliver, what to drop and why.
 */
export function planCatchup(
  missed: readonly MissedNotification[],
  opts: CatchupOptions,
): CatchupPlan {
  const offsetMinutes = opts.offsetMinutes ?? 0
  const deliveredToday = opts.deliveredToday ?? 0
  const windowMinutes = opts.staleWindowMinutes ?? CATCHUP_STALE_WINDOW_MINUTES
  const bounds = localDayBoundsIso(offsetMinutes, opts.now)
  const nowMs = (typeof opts.now === 'string' ? new Date(opts.now) : opts.now).getTime()
  const staleBeforeMs = nowMs - windowMinutes * 60_000

  const dropped: CatchupDropped[] = []
  const freshest = new Map<NotificationCategory, MissedNotification>()

  for (const item of missed) {
    const at = new Date(item.scheduledAtIso).getTime()
    if (!Number.isFinite(at) || at < staleBeforeMs) {
      dropped.push({ item, reason: 'stale' })
      continue
    }
    const current = freshest.get(item.category)
    if (!current || new Date(current.scheduledAtIso).getTime() < at) {
      if (current) dropped.push({ item: current, reason: 'coalesced' })
      freshest.set(item.category, item)
    } else {
      dropped.push({ item, reason: 'coalesced' })
    }
  }

  const deliveries: CatchupDelivery[] = []
  let remaining = Math.max(0, opts.dailyCap - deliveredToday)
  for (const category of NOTIFICATION_CATEGORIES) {
    const item = freshest.get(category)
    if (!item) continue
    if (remaining <= 0) {
      dropped.push({ item, reason: 'cap' })
      continue
    }
    const sameCategory = missed.filter((m) => m.category === category).length
    deliveries.push({ item, body: catchupBody(sameCategory, item.title) })
    remaining -= 1
  }

  return {
    dayKey: bounds.dayKey,
    deliveries,
    dropped,
    deliveredTodayAfter: deliveredToday + deliveries.length,
  }
}
