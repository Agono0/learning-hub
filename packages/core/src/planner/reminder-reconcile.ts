/**
 * Reminders that queued while the device was offline (19.12, PLN-215). On reconnect a stale one is
 * dropped with a count rather than dumped on the user, a safety or account notice never is, and
 * a dropped or delivered reminder is settled in the record so it cannot fire again. Pure rules;
 * the delivery record here stands in for the PLN-141 record, which is not on main.
 */

/** The one window, in minutes. The notice copy reads this same constant (PLN-215 rule 7). */
export const RECONCILE_WINDOW_MINUTES = 60
const WINDOW_MS = RECONCILE_WINDOW_MINUTES * 60_000

export type ReminderKind = 'study' | 'exam' | 'habit' | 'review' | 'safety' | 'account'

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
