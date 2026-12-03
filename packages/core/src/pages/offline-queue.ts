/**
 * Offline edit queue (spec PGS-351). Pure data structure: the browser database
 * adapter stores `OfflineQueue` as JSON and calls these functions.
 */

export const QUEUE_MAX_CHANGES = 5000
export const QUEUE_MAX_BYTES = 20 * 1024 * 1024
export const QUEUE_PARALLEL_PAGES = 4

export interface QueuedChange {
  /** Monotonic number, never reused (rule 1). */
  seq: number
  pageId: string
  /** Serialized change body. */
  body: string
  bytes: number
}

export interface RejectedChange extends QueuedChange {
  reason: string
}

export interface OfflineQueue {
  nextSeq: number
  changes: QueuedChange[]
  rejected: RejectedChange[]
}

export const emptyQueue: OfflineQueue = { nextSeq: 1, changes: [], rejected: [] }

export type QueueWarning = 'none' | 'near-limit' | 'over-limit'

const utf8Bytes = (s: string) => new TextEncoder().encode(s).length

export function enqueue(q: OfflineQueue, pageId: string, body: string): OfflineQueue {
  const change: QueuedChange = { seq: q.nextSeq, pageId, body, bytes: utf8Bytes(body) }
  return { ...q, nextSeq: q.nextSeq + 1, changes: [...q.changes, change] }
}

export function queueBytes(q: OfflineQueue): number {
  return q.changes.reduce((n, c) => n + c.bytes, 0)
}

/** Over the limits only warns and keeps the queue (rule 4). Near is 90 percent. */
export function queueWarning(q: OfflineQueue): QueueWarning {
  const bytes = queueBytes(q)
  if (q.changes.length > QUEUE_MAX_CHANGES || bytes > QUEUE_MAX_BYTES) return 'over-limit'
  if (q.changes.length > QUEUE_MAX_CHANGES * 0.9 || bytes > QUEUE_MAX_BYTES * 0.9)
    return 'near-limit'
  return 'none'
}

/** Pending count shown in the popover: changes not yet acknowledged (rule 7). */
export function pendingCount(q: OfflineQueue): number {
  return q.changes.length
}

/**
 * Next send plan on reconnect: in order per page, up to 4 pages at once (rule 3).
 * Returns the first change of each of the first four pages, ordered by seq.
 */
export function nextSendBatch(
  q: OfflineQueue,
  inFlightPages: ReadonlySet<string> = new Set(),
): QueuedChange[] {
  const seen = new Set<string>(inFlightPages)
  const out: QueuedChange[] = []
  for (const c of q.changes) {
    if (seen.has(c.pageId)) continue
    seen.add(c.pageId)
    out.push(c)
    if (out.length + inFlightPages.size >= QUEUE_PARALLEL_PAGES) break
  }
  return out
}

/** Remove an acknowledged change. */
export function acknowledge(q: OfflineQueue, seq: number): OfflineQueue {
  return { ...q, changes: q.changes.filter((c) => c.seq !== seq) }
}

/**
 * A rejected change moves to the rejected list with its reason (rule 5). Later
 * changes to the same page stay queued, so the person can still sync them.
 */
export function reject(q: OfflineQueue, seq: number, reason: string): OfflineQueue {
  const c = q.changes.find((x) => x.seq === seq)
  if (!c) return q
  return {
    ...q,
    changes: q.changes.filter((x) => x.seq !== seq),
    rejected: [...q.rejected, { ...c, reason }],
  }
}

/** The warning shown before site data is cleared, or null when the queue is empty (rule 8). */
export function clearDataWarning(q: OfflineQueue): { unsent: number } | null {
  return q.changes.length > 0 ? { unsent: q.changes.length } : null
}

/** Attachment uploads wait for their page changes (rule 6). */
export function attachmentReady(q: OfflineQueue, pageId: string): boolean {
  return !q.changes.some((c) => c.pageId === pageId)
}

/**
 * The version of the stored shape. A payload without this version is not read as a queue: an
 * unreadable payload used to become an empty queue, which reads as "nothing was queued" and is
 * silent loss of the person's unsent work.
 */
export const QUEUE_FORMAT_VERSION = 1

/** What the browser stores: the queue plus the version of the shape it was written in. */
export interface StoredQueue {
  version: number
  queue: OfflineQueue
}

export type StoredQueueRefusal = 'unreadable' | 'unknown-version'

export type StoredQueueRead =
  { ok: true; queue: OfflineQueue } | { ok: false; reason: StoredQueueRefusal; raw: string }

/**
 * Read a stored payload without ever discarding it. `null`, `undefined` and `''` mean nothing was
 * stored yet, which is the one case that legitimately starts empty. Anything else that will not
 * parse, or that carries a version this build does not know, is refused and handed back with its raw
 * text so the caller can keep it aside and say so; it is never replaced by an empty queue.
 */
export function readStoredQueue(raw: string | null | undefined): StoredQueueRead {
  if (raw === null || raw === undefined || raw === '') return { ok: true, queue: emptyQueue }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, reason: 'unreadable', raw }
  }
  if (parsed === null || typeof parsed !== 'object') return { ok: false, reason: 'unreadable', raw }
  const stored = parsed as Partial<StoredQueue>
  if (stored.version !== QUEUE_FORMAT_VERSION) return { ok: false, reason: 'unknown-version', raw }
  const queue = stored.queue as Partial<OfflineQueue> | undefined
  if (
    queue === undefined ||
    !Array.isArray(queue.changes) ||
    !Array.isArray(queue.rejected) ||
    typeof queue.nextSeq !== 'number'
  )
    return { ok: false, reason: 'unreadable', raw }
  return {
    ok: true,
    queue: { nextSeq: queue.nextSeq, changes: queue.changes, rejected: queue.rejected },
  }
}

/** The payload to store, carrying the version so a later format can be told apart from this one. */
export function writeStoredQueue(queue: OfflineQueue): StoredQueue {
  return { version: QUEUE_FORMAT_VERSION, queue }
}
