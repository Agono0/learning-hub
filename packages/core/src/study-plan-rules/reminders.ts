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

/* ------------------------------------------------------------------ offline queue (PLN-215)

   One implementation. The offline-reconcile rule used to live in `core/planner/reminder-reconcile.ts`
   beside this file, and both cited the same delivery rule; the reconcile now lives here, next to the
   reminder times and the delivery pruning it settles into, and that file is gone.
*/

export type ReminderKind = 'study' | 'exam' | 'habit' | 'review' | 'safety' | 'account'

/** The one window, in minutes. The notice copy reads this same constant (PLN-215 rule 7). */
export const RECONCILE_WINDOW_MINUTES = 60
const WINDOW_MS = RECONCILE_WINDOW_MINUTES * 60_000

/** Kinds the age rule never drops (PLN-215 rule 3). */
export const PROTECTED_KINDS: readonly ReminderKind[] = ['safety', 'account']

export interface QueuedReminder {
  id: string
  kind: ReminderKind
  /** When it was due, in epoch ms. */
  dueAt: number
  /** The block it is about, or null for a reminder with no block. */
  blockId: string | null
}

export type BlockState = 'unchanged' | 'moved' | 'deleted'

export interface DeliveryRecord {
  /** Every reminder that has been delivered or dropped, so none fires twice (rule 4). */
  settled: Readonly<Record<string, 'delivered' | 'dropped'>>
  /** Running local total of dropped reminders. */
  droppedCount: number
  /** True once the count has been sent as a diagnostic. */
  diagnosticSent: boolean
}

export const EMPTY_RECORD: DeliveryRecord = { settled: {}, droppedCount: 0, diagnosticSent: false }

export type DropReason = 'stale' | 'block-changed'

export interface ReconcileInput {
  queue: readonly QueuedReminder[]
  record: DeliveryRecord
  now: number
  /** The user's switch. When false, stale reminders are delivered late (PLN-215 rule 6). */
  dropStale: boolean
  blockState: (blockId: string) => BlockState
}

export interface ReconcileResult {
  deliver: QueuedReminder[]
  dropped: { reminder: QueuedReminder; reason: DropReason }[]
  /** Reminders skipped because the record says they were already settled. */
  alreadySettled: string[]
  record: DeliveryRecord
  /** What the notice centre line needs. Null when nothing was dropped. */
  notice: null | { key: 'reminders.dropped'; count: number; windowMinutes: number }
}

/**
 * Decide what to deliver on reconnect. A reminder for a block that moved or was deleted is dropped
 * whatever its age (rule 8), except a protected kind, which has no block to lose. A stale one is
 * dropped when `dropStale` is on and the kind is not protected (rules 1 to 3). Delivery is oldest
 * first.
 */
export function reconcileReminders(input: ReconcileInput): ReconcileResult {
  const deliver: QueuedReminder[] = []
  const dropped: ReconcileResult['dropped'] = []
  const alreadySettled: string[] = []
  const settled: Record<string, 'delivered' | 'dropped'> = { ...input.record.settled }
  for (const r of [...input.queue].sort((a, b) => a.dueAt - b.dueAt || a.id.localeCompare(b.id))) {
    if (settled[r.id]) {
      alreadySettled.push(r.id)
      continue
    }
    const protectedKind = PROTECTED_KINDS.includes(r.kind)
    if (!protectedKind && r.blockId !== null && input.blockState(r.blockId) !== 'unchanged') {
      dropped.push({ reminder: r, reason: 'block-changed' })
      settled[r.id] = 'dropped'
      continue
    }
    const stale = input.now - r.dueAt > WINDOW_MS
    if (!protectedKind && stale && input.dropStale) {
      dropped.push({ reminder: r, reason: 'stale' })
      settled[r.id] = 'dropped'
      continue
    }
    deliver.push(r)
    settled[r.id] = 'delivered'
  }
  const droppedCount = input.record.droppedCount + dropped.length
  return {
    deliver,
    dropped,
    alreadySettled,
    record: { settled, droppedCount, diagnosticSent: input.record.diagnosticSent },
    notice:
      dropped.length === 0
        ? null
        : {
            key: 'reminders.dropped',
            count: dropped.length,
            windowMinutes: RECONCILE_WINDOW_MINUTES,
          },
  }
}

/**
 * The diagnostic is the count and nothing else, sent once (PLN-215 rule 5). Returns null if it was
 * already sent or there is nothing to send.
 */
export function takeDiagnostic(
  record: DeliveryRecord,
): null | { payload: { droppedCount: number }; record: DeliveryRecord } {
  if (record.diagnosticSent || record.droppedCount === 0) return null
  return {
    payload: { droppedCount: record.droppedCount },
    record: { ...record, diagnosticSent: true },
  }
}
