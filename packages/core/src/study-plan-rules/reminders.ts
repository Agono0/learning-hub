/**
 * Learning HUB: planner reminders and quiet hours (PLN-141, PLN-142).
 * A reminder fires once. Moving or completing an item cancels the old one
 * first. Quiet hours hold a reminder until the window ends, never drop it,
 * and never apply a default window the person did not set.
 */

export const REMINDER_OFFSETS_MIN = [5, 10, 15, 30, 60, 1440] as const
export type ReminderOffset = (typeof REMINDER_OFFSETS_MIN)[number]

export const DELIVERY_RECORD_MS = 7 * 24 * 60 * 60 * 1000

export type ReminderSpec =
  { kind: 'offset'; minutes: ReminderOffset } | { kind: 'absolute'; at: number }

export type ReminderRefusal = 'past_reminder' | 'past_item' | 'bad_offset'

export function reminderTime(spec: ReminderSpec, itemStart: number): number | null {
  if (spec.kind === 'absolute') return Number.isFinite(spec.at) ? spec.at : null
  if (!(REMINDER_OFFSETS_MIN as readonly number[]).includes(spec.minutes)) return null
  return itemStart - spec.minutes * 60_000
}

/** A reminder whose time has already passed, or one for a past block, is refused with the reason. */
export function validateReminder(
  spec: ReminderSpec,
  itemStart: number,
  nowMs: number,
): { ok: true; fireAt: number } | { ok: false; reason: ReminderRefusal } {
  if (itemStart <= nowMs) return { ok: false, reason: 'past_item' }
  const at = reminderTime(spec, itemStart)
  if (at === null) return { ok: false, reason: 'bad_offset' }
  if (at <= nowMs) return { ok: false, reason: 'past_reminder' }
  return { ok: true, fireAt: at }
}

export interface Scheduled {
  itemId: string
  notificationId: string
  fireAt: number
}

export type SchedulerOp =
  { op: 'cancel'; notificationId: string } | { op: 'schedule'; itemId: string; fireAt: number }

/** Moving an item cancels the old notification first, then schedules the new one. */
export function rescheduleOps(
  existing: Scheduled | null,
  itemId: string,
  newFireAt: number | null,
): SchedulerOp[] {
  const ops: SchedulerOp[] = []
  if (existing) ops.push({ op: 'cancel', notificationId: existing.notificationId })
  if (newFireAt !== null) ops.push({ op: 'schedule', itemId, fireAt: newFireAt })
  return ops
}

/** Completing an item cancels its reminder. */
export function completeOps(existing: Scheduled | null): SchedulerOp[] {
  return existing ? [{ op: 'cancel', notificationId: existing.notificationId }] : []
}

export interface DeliveryRecord {
  itemId: string
  fireAt: number
  deliveredAt: number
}

/** Reconcile on open: a reminder the platform already delivered is not shown again. */
export function alreadyDelivered(
  records: readonly DeliveryRecord[],
  itemId: string,
  fireAt: number,
): boolean {
  return records.some((r) => r.itemId === itemId && r.fireAt === fireAt)
}

/** Records are kept locally for seven days so a duplicate can be detected. */
export function pruneDeliveries(
  records: readonly DeliveryRecord[],
  nowMs: number,
): DeliveryRecord[] {
  return records.filter((r) => nowMs - r.deliveredAt < DELIVERY_RECORD_MS)
}

export interface QuietWindow {
  /** Minutes after local midnight. A window may cross midnight. */
  startMin: number
  endMin: number
}

/** Per weekday, 0 = Sunday. A missing day has no window. */
export type QuietHours = Partial<Record<0 | 1 | 2 | 3 | 4 | 5 | 6, QuietWindow>>

export function everyDay(w: QuietWindow): QuietHours {
  return { 0: w, 1: w, 2: w, 3: w, 4: w, 5: w, 6: w }
}

export interface LocalParts {
  weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6
  minutes: number
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Local weekday and minute of day in an IANA zone. */
export function localParts(ms: number, timeZone: string): LocalParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(ms))
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return {
    weekday: WEEKDAYS.indexOf(get('weekday')) as LocalParts['weekday'],
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
  }
}

function inWindow(minutes: number, w: QuietWindow): boolean {
  if (w.startMin === w.endMin) return false
  return w.startMin < w.endMin
    ? minutes >= w.startMin && minutes < w.endMin
    : minutes >= w.startMin || minutes < w.endMin
}

/**
 * When does the window containing this instant end? Null when it is not in
 * quiet hours. With no quiet hours set nothing is ever held.
 */
export function quietWindowEnd(
  ms: number,
  hours: QuietHours | null,
  timeZone: string,
): number | null {
  if (!hours) return null
  const p = localParts(ms, timeZone)
  const today = hours[p.weekday]
  const prev = hours[((p.weekday + 6) % 7) as LocalParts['weekday']]
  let endMin: number | null = null
  if (
    today &&
    inWindow(p.minutes, today) &&
    (today.startMin < today.endMin || p.minutes >= today.startMin)
  ) {
    endMin = today.endMin
  } else if (prev && prev.startMin > prev.endMin && p.minutes < prev.endMin) {
    endMin = prev.endMin
  }
  if (endMin === null) return null
  const minutesUntil = (endMin - p.minutes + 1440) % 1440
  return ms - (ms % 60_000) + (minutesUntil === 0 ? 1440 : minutesUntil) * 60_000
}

export type Urgency = 'normal' | 'security' | 'sync-decision' | 'data-loss'

export type HoldDecision =
  | { action: 'deliver' }
  | { action: 'hold'; until: number; note: 'held-by-quiet-hours' }
  | { action: 'skip'; reason: 'item-already-started' }

/**
 * A held reminder is delivered at the end of the window with a note. If the
 * item has started by then it is not delivered at all. Security notices, a
 * sync that needs a decision and a data-loss warning are never held.
 */
export function holdDecision(input: {
  fireAt: number
  itemStart: number
  urgency: Urgency
  hours: QuietHours | null
  timeZone: string
}): HoldDecision {
  if (input.urgency !== 'normal') return { action: 'deliver' }
  const end = quietWindowEnd(input.fireAt, input.hours, input.timeZone)
  if (end === null) return { action: 'deliver' }
  if (input.itemStart <= end) return { action: 'skip', reason: 'item-already-started' }
  return { action: 'hold', until: end, note: 'held-by-quiet-hours' }
}

/** Social notices are muted for the window and arrive as one summary afterwards. */
export function summarizeSocial(heldCount: number): { summary: boolean; count: number } {
  return { summary: heldCount > 0, count: heldCount }
}

/** A calendar export never carries reminders as events. */
export function reminderIsCalendarEvent(): false {
  return false
}
