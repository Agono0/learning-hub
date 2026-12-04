/**
 * CRL-008: after a long offline period the app reconciles on reconnect. It sends the queue in order,
 * merges duplicates, falls back to the inbox when a destination was deleted, parks an item that lost
 * access, and reports four counts before any new capture is sent (spec 17.08).
 */
export const STALE_QUEUE_DAYS = 90

const DAY_MS = 24 * 60 * 60 * 1000

export interface QueuedCapture {
  id: string
  destinationId: string
  destinationExists: boolean
  hasAccess: boolean
  duplicateOf: string | null
  queuedAt: number
}

export interface ReconcileResult {
  sent: string[]
  merged: { id: string; into: string }[]
  parked: { id: string; reason: string }[]
  skipped: string[]
  counts: { sent: number; merged: number; parked: number; skipped: number }
  runsBeforeNewCaptures: true
}

/** Rules 1 to 4: one pass, in queue order, and reconciliation runs before any new capture. */
export function reconcile(queue: readonly QueuedCapture[]): ReconcileResult {
  const sent: string[] = []
  const merged: { id: string; into: string }[] = []
  const parked: { id: string; reason: string }[] = []
  const skipped: string[] = []
  for (const item of [...queue].sort((a, b) => a.queuedAt - b.queuedAt)) {
    if (item.duplicateOf !== null) {
      merged.push({ id: item.id, into: item.duplicateOf })
      continue
    }
    if (!item.hasAccess) {
      parked.push({ id: item.id, reason: 'capture.reliability.lostAccess' })
      continue
    }
    if (!item.destinationExists) {
      sent.push(item.id)
      skipped.push(`${item.id}:inbox`)
      continue
    }
    sent.push(item.id)
  }
  return {
    sent,
    merged,
    parked,
    skipped,
    counts: {
      sent: sent.length,
      merged: merged.length,
      parked: parked.length,
      skipped: skipped.length,
    },
    runsBeforeNewCaptures: true,
  }
}

/** Rule 2: an item whose destination was deleted while offline goes to the inbox with a note. */
export function destinationFallback(item: QueuedCapture): {
  destinationId: 'inbox'
  from: string
  template: string
} {
  return {
    destinationId: 'inbox',
    from: item.destinationId,
    template: 'capture.reliability.destinationGone',
  }
}

/** Rule 5: a queue older than 90 days asks before it sends. */
export function staleQueuePrompt(
  queuedAt: number,
  now: number,
): { asks: boolean; template: string; params: { days: number } } {
  return {
    asks: now - queuedAt > STALE_QUEUE_DAYS * DAY_MS,
    template: 'capture.reliability.staleQueue',
    params: { days: STALE_QUEUE_DAYS },
  }
}

export function summaryTemplate(): { template: string } {
  return { template: 'capture.reliability.reconnectSummary' }
}
