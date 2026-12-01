/**
 * What happens when the connection comes back (OFS-007).
 *
 * Reconnecting is not a stampede. The queued writes go first, in the order they were made, then the
 * reads that were waiting; a large sync waits for a charger when the battery is low; and the reader
 * gets one short summary at the end that names any conflict instead of a stream of toasts.
 *
 * What it does not do: it does not perform a sync. It orders the work and describes the summary.
 */

/** One queued piece of work. */
export interface QueuedWork {
  id: string
  kind: 'write' | 'read' | 'upload'
  /** When it was queued, so the order is the reader's order. */
  queuedAt: number
  /** Bytes it will send, for the battery decision. */
  bytes?: number
}

/** The order reconnect works in: writes, then reads, then uploads, each in queue order. */
export function reconnectOrder(work: readonly QueuedWork[]): QueuedWork[] {
  const rank = (kind: QueuedWork['kind']): number =>
    kind === 'write' ? 0 : kind === 'read' ? 1 : 2
  return [...work].sort((a, b) => rank(a.kind) - rank(b.kind) || a.queuedAt - b.queuedAt)
}

/** Below this charge, a large sync waits for a charger. */
export const LOW_BATTERY_PERCENT = 20

/** Above this many bytes, a sync counts as large. */
export const LARGE_SYNC_BYTES = 5_000_000

/**
 * Whether the work may run now (rule 4).
 *
 * A small queue runs whatever the battery; a large one waits below twenty percent, and says why rather
 * than looking stuck.
 */
export function canSyncNow(opts: {
  batteryPercent: number | null
  charging: boolean
  queuedBytes: number
}): { allowed: boolean; reasonKey: string | null } {
  const { batteryPercent, charging, queuedBytes } = opts
  if (charging) return { allowed: true, reasonKey: null }
  if (queuedBytes <= LARGE_SYNC_BYTES) return { allowed: true, reasonKey: null }
  if (batteryPercent === null || batteryPercent >= LOW_BATTERY_PERCENT)
    return { allowed: true, reasonKey: null }
  return { allowed: false, reasonKey: 'a16.offline.reconnect.lowBattery' }
}

/** The one summary the reader gets at the end (rule 2). */
export interface ReconnectSummary {
  sent: number
  failed: number
  conflicts: string[]
  key: string
  params: { sent: number; failed: number; conflicts: number }
}

/** Build the summary from what actually happened (rules 2 and 3). */
export function reconnectSummary(result: {
  sent: number
  failed: number
  conflicts: readonly string[]
}): ReconnectSummary {
  const sent = Math.max(0, Math.floor(result.sent))
  const failed = Math.max(0, Math.floor(result.failed))
  const conflicts = [...result.conflicts]
  const key =
    conflicts.length > 0
      ? 'a16.offline.reconnect.summaryConflicts'
      : 'a16.offline.reconnect.summary'
  return { sent, failed, conflicts, key, params: { sent, failed, conflicts: conflicts.length } }
}

/** True when the summary is worth showing at all. */
export function shouldShowSummary(summary: ReconnectSummary): boolean {
  return summary.sent > 0 || summary.failed > 0 || summary.conflicts.length > 0
}
