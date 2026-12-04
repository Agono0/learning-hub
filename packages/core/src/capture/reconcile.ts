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

/** CAP-6: a drain that follows a gap longer than this reconciles and shows the summary line. */
export const RECONCILE_GAP_MS = 60 * 60 * 1000

/** Two queued captures of the same thing this close together are one capture (the server's own window). */
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000

/** True when the oldest queued item is more than an hour older than `now`. */
export function isLongGap(oldestQueuedAt: number | null, now: number): boolean {
  return oldestQueuedAt !== null && now - oldestQueuedAt > RECONCILE_GAP_MS
}

interface OutboxLike {
  clientId: string
  body: unknown
  queuedAt: number
}

function bodyField(body: unknown, key: string): string {
  const v = (body as Record<string, unknown> | null)?.[key]
  return typeof v === 'string' ? v.trim() : ''
}

/**
 * Outbox rows as reconcile input. A row names its destination in `destinationId` and has none when
 * it goes to the inbox. A row is a duplicate of an earlier one with the same link (or text) queued
 * within ten minutes. Access is not known on the device, so a row is never parked here; the server
 * is the judge of access and answers with a failure the drain reports.
 */
export function queuedFromOutbox(
  items: readonly OutboxLike[],
  destinationExists: (destinationId: string) => boolean,
): QueuedCapture[] {
  const ordered = [...items].sort((a, b) => a.queuedAt - b.queuedAt)
  const seen: { key: string; id: string; at: number }[] = []
  return ordered.map((item) => {
    const destinationId = bodyField(item.body, 'destinationId') || 'inbox'
    const key = (bodyField(item.body, 'sourceUrl') || bodyField(item.body, 'text')).toLowerCase()
    const first = key
      ? seen.find((s) => s.key === key && Math.abs(item.queuedAt - s.at) <= DUPLICATE_WINDOW_MS)
      : undefined
    if (key && !first) seen.push({ key, id: item.clientId, at: item.queuedAt })
    return {
      id: item.clientId,
      destinationId,
      destinationExists: destinationId === 'inbox' || destinationExists(destinationId),
      hasAccess: true,
      duplicateOf: first ? first.id : null,
      queuedAt: item.queuedAt,
    }
  })
}

export interface ReconcileSummary {
  sent: number
  waiting: number
  failed: number
  failedReason: string | null
  merged: number
}

/** The four counts of one drain. Merged rows still go to the server, which merges them, so they leave `sent`. */
export function summarizeDrain(
  drain: { sent: number; retry: number; failed: number },
  plan: ReconcileResult,
  failedReason: string | null,
): ReconcileSummary {
  const merged = plan.counts.merged
  return {
    sent: Math.max(0, drain.sent - merged),
    waiting: drain.retry,
    failed: drain.failed,
    failedReason: drain.failed > 0 ? failedReason : null,
    merged,
  }
}

const REASONS: Record<string, { en: string; ar: string }> = {
  too_large: { en: 'too large', ar: 'كبير جدًا' },
  rejected: { en: 'rejected', ar: 'مرفوض' },
}

/** "12 sent, 2 waiting, 1 failed (too large), 0 merged", in the reader's language. */
export function reconcileLine(s: ReconcileSummary, locale = 'en'): string {
  const ar = locale.startsWith('ar')
  const nf = new Intl.NumberFormat(ar ? 'ar-EG' : 'en')
  const n = (v: number) => nf.format(v)
  const reason = REASONS[s.failedReason ?? 'rejected'] ?? REASONS.rejected!
  if (ar) {
    const failed = s.failed > 0 ? `${n(s.failed)} فشل (${reason.ar})` : `${n(0)} فشل`
    return `${n(s.sent)} أُرسل، ${n(s.waiting)} ينتظر، ${failed}، ${n(s.merged)} مدمج`
  }
  const failed = s.failed > 0 ? `${n(s.failed)} failed (${reason.en})` : `${n(0)} failed`
  return `${n(s.sent)} sent, ${n(s.waiting)} waiting, ${failed}, ${n(s.merged)} merged`
}
