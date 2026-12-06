/**
 * Offline edit queue (spec PGS-351). Pure data structure: the browser database
 * adapter stores `OfflineQueue` as JSON and calls these functions.
 *
 * A row carries more than the bytes to resend (spec 12.22 HIS-280): the kind of change, when it was
 * queued, the object's own name and the state it is in, so a learner can open the queue and read
 * what is waiting instead of one number. Those fields arrived in format version 2; a version 1
 * payload still reads, with the fields it never had left empty rather than invented.
 */

export const QUEUE_MAX_CHANGES = 5000
export const QUEUE_MAX_BYTES = 20 * 1024 * 1024
export const QUEUE_PARALLEL_PAGES = 4

/** What kind of change a row carries. Closed set: a new kind is a new word in every language. */
export type QueuedChangeKind = 'create' | 'edit' | 'delete' | 'comment'

/**
 * Where a row is in its life. Closed set, and the only states a row may show: a row that is none of
 * these is a bug, not an unknown state.
 */
export type QueuedChangeState = 'queued' | 'sending' | 'retrying' | 'failed' | 'conflict'

export const QUEUED_CHANGE_KINDS: readonly QueuedChangeKind[] = [
  'create',
  'edit',
  'delete',
  'comment',
]
export const QUEUED_CHANGE_STATES: readonly QueuedChangeState[] = [
  'queued',
  'sending',
  'retrying',
  'failed',
  'conflict',
]

/** What a caller knows about a change when it queues it. Every field is optional on purpose. */
export interface QueuedDescriptor {
  kind?: QueuedChangeKind
  /** Epoch milliseconds. Absent means "this build does not know when", never "just now". */
  queuedAt?: number
  /**
   * The object's name as the learner knows it. `null` is a row whose object can no longer be read: it
   * is shown by kind and time only, because a name is a disclosure about content the learner lost
   * access to (HIS-280 rule 5).
   */
  label?: string | null
}

export interface QueuedChange {
  /** Monotonic number, never reused (rule 1). */
  seq: number
  pageId: string
  /** Serialized change body. */
  body: string
  bytes: number
  /** Absent on a row written by format version 1. Read as `edit`. */
  kind?: QueuedChangeKind
  /** Absent on a row written by format version 1, and unknown then. */
  queuedAt?: number
  /** Absent means `queued`. */
  state?: QueuedChangeState
  /** The object's name, or null when the learner can no longer read the object. */
  label?: string | null
}

export interface RejectedChange extends QueuedChange {
  /** The server's own words, kept verbatim so a report can carry them. */
  reason: string
  /** The closed-set code this reason was read as, when the caller classified it. */
  code?: string
  /** The transport or server code (an HTTP status, an error code), for a report. */
  errorCode?: string
}

export interface OfflineQueue {
  nextSeq: number
  changes: QueuedChange[]
  rejected: RejectedChange[]
}

export const emptyQueue: OfflineQueue = { nextSeq: 1, changes: [], rejected: [] }

export type QueueWarning = 'none' | 'near-limit' | 'over-limit'

const utf8Bytes = (s: string) => new TextEncoder().encode(s).length

export function enqueue(
  q: OfflineQueue,
  pageId: string,
  body: string,
  descriptor: QueuedDescriptor = {},
): OfflineQueue {
  const change: QueuedChange = {
    seq: q.nextSeq,
    pageId,
    body,
    bytes: utf8Bytes(body),
    kind: descriptor.kind ?? 'edit',
    state: 'queued',
    ...(descriptor.queuedAt === undefined ? {} : { queuedAt: descriptor.queuedAt }),
    ...(descriptor.label === undefined ? {} : { label: descriptor.label }),
  }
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

/**
 * Move one queued row to a state the sender reports (sending, retrying, conflict). A row that is not
 * in the queue is left alone: an acknowledgement that arrived late must not resurrect it.
 */
export function setRowState(q: OfflineQueue, seq: number, state: QueuedChangeState): OfflineQueue {
  let touched = false
  const changes = q.changes.map((c) => {
    if (c.seq !== seq) return c
    touched = true
    return { ...c, state }
  })
  return touched ? { ...q, changes } : q
}

/**
 * Retry exactly one row (HIS-281 rule 6): the row goes back to `queued` at its own position, and no
 * other row is touched. Retrying the whole queue is not an action a learner can take, because one
 * refused row would hide the reason for every row behind it.
 */
export function retryOne(q: OfflineQueue, seq: number): OfflineQueue {
  return setRowState(q, seq, 'queued')
}

/** Drop exactly one row, from the pending list or from the refused list. */
export function discardOne(q: OfflineQueue, seq: number): OfflineQueue {
  return {
    ...q,
    changes: q.changes.filter((c) => c.seq !== seq),
    rejected: q.rejected.filter((c) => c.seq !== seq),
  }
}

/**
 * A refused row keeps the server's words and the closed-set code they were read as, so the row can
 * say why it is stuck and offer the one action that clears it (HIS-281 rules 1 and 2).
 */
export function rejectWith(
  q: OfflineQueue,
  seq: number,
  reason: string,
  detail: { code?: string; errorCode?: string } = {},
): OfflineQueue {
  const c = q.changes.find((x) => x.seq === seq)
  if (!c) return q
  return {
    ...q,
    changes: q.changes.filter((x) => x.seq !== seq),
    rejected: [
      ...q.rejected,
      {
        ...c,
        state: 'failed',
        reason,
        ...(detail.code === undefined ? {} : { code: detail.code }),
        ...(detail.errorCode === undefined ? {} : { errorCode: detail.errorCode }),
      },
    ],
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
export const QUEUE_FORMAT_VERSION = 2

/**
 * The oldest format this build still reads. Version 1 rows carry no kind, time, state or name; they
 * are read with those fields absent, and a reader must not fill them with a guess.
 */
export const QUEUE_MIN_READABLE_VERSION = 1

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
  if (
    typeof stored.version !== 'number' ||
    stored.version < QUEUE_MIN_READABLE_VERSION ||
    stored.version > QUEUE_FORMAT_VERSION
  )
    return { ok: false, reason: 'unknown-version', raw }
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
    queue: {
      nextSeq: queue.nextSeq,
      changes: queue.changes.map(normalizeRow),
      rejected: queue.rejected.map(normalizeRow),
    },
  }
}

/**
 * A row from any readable format, with the fields that format never had left absent. Nothing is
 * filled in: a version 1 row has no queued time, and writing `Date.now()` into it would tell the
 * learner a wrong time with full confidence.
 */
function normalizeRow<T extends QueuedChange>(row: T): T {
  const kind = QUEUED_CHANGE_KINDS.includes(row.kind as QueuedChangeKind)
    ? (row.kind as QueuedChangeKind)
    : undefined
  const state = QUEUED_CHANGE_STATES.includes(row.state as QueuedChangeState)
    ? (row.state as QueuedChangeState)
    : undefined
  const queuedAt = typeof row.queuedAt === 'number' ? row.queuedAt : undefined
  const label = typeof row.label === 'string' ? row.label : row.label === null ? null : undefined
  // The rest of the row (a refused row's `reason` and code) travels unchanged: this function
  // normalizes the fields version 2 added, and nothing else.
  return {
    ...row,
    bytes: typeof row.bytes === 'number' ? row.bytes : utf8Bytes(String(row.body ?? '')),
    ...(kind === undefined ? { kind: undefined } : { kind }),
    ...(state === undefined ? { state: undefined } : { state }),
    ...(queuedAt === undefined ? { queuedAt: undefined } : { queuedAt }),
    ...(label === undefined ? { label: undefined } : { label }),
  }
}

/** The payload to store, carrying the version so a later format can be told apart from this one. */
export function writeStoredQueue(queue: OfflineQueue): StoredQueue {
  return { version: QUEUE_FORMAT_VERSION, queue }
}
