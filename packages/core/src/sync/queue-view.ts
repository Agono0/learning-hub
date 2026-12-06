/**
 * The offline queue as rows a learner can read (spec 12.22 HIS-280, HIS-281, HIS-282).
 *
 * The queue itself is a list of bodies with byte counts, which is what the sender needs and not what
 * a person needs. This module turns it into rows: what changed, when it was queued, what state it is
 * in, why a stuck row is stuck and the one action that clears it. It is pure and reads only the
 * local queue, so the list works offline by construction and opening it cannot send anything.
 *
 * Two rules decide the shape of everything below:
 * - The count is exact even when the list is capped (HIS-060): `total` counts every row that matches
 *   the filter, `rows` is the first hundred, and `hidden` says how many are not drawn.
 * - Nothing is invented. A row written by an older format has no queued time, so it shows none; a row
 *   whose object the learner can no longer read shows its kind and time and no name.
 */
import {
  QUEUED_CHANGE_STATES,
  type QueuedChangeKind,
  type QueuedChangeState,
  type OfflineQueue,
  type QueuedChange,
  type RejectedChange,
} from '../pages/offline-queue'
import {
  QUEUE_REASON_CODES,
  classifyQueueFailure,
  queueActionFor,
  type QueueAction,
  type QueueReason,
  type QueueReasonCode,
} from './queue-reasons'

/** How many rows the list draws. Past this the person gets a count, not an endless list. */
export const QUEUE_VIEW_LIMIT = 100

/** A row waiting longer than this raises one notice with its reason and its action (HIS-281 rule 7). */
export const QUEUE_STUCK_AFTER_MS = 24 * 60 * 60 * 1000

export interface QueueRow {
  seq: number
  kind: QueuedChangeKind
  state: QueuedChangeState
  /** Epoch milliseconds, or null when the stored row never carried a time. */
  queuedAt: number | null
  /** The object's name, or null when the learner can no longer read the object. */
  label: string | null
  /**
   * False when the queued row never carried a name at all. That is not the same as an object the
   * learner cannot read: one is a caller that did not say, the other is access that went away, and a
   * row must not accuse the learner of losing access it still has.
   */
  nameRecorded: boolean
  /** False when the row has no name to show: the row is drawn by kind and time only. */
  readable: boolean
  /** Why the row is not sending, for a row that is stuck; null for one that is only waiting its turn. */
  reason: QueueReason | null
  /** The one action for this row, or null when the row needs none (it is queued or sending). */
  action: QueueAction | null
  /** Milliseconds since it was queued, or null when the time is unknown. */
  ageMs: number | null
  /** Waiting longer than {@link QUEUE_STUCK_AFTER_MS} in a state that will not clear by itself. */
  stuck: boolean
  /** The change's size, so a "too large" sentence can state it. */
  bytes: number
}

export type QueueFilter = QueuedChangeState | 'all'

export interface QueueViewInput {
  /** Fixed clock for tests; defaults to the wall clock. */
  now?: number
  filter?: QueueFilter
  limit?: number
  /** False when the device is offline now, which is the first thing a reason may say. */
  online?: boolean
  /** The workspace the rows belong to, for a permission reason. */
  workspace?: string
}

export interface QueueView {
  /** The rows to draw, oldest first, capped at the limit. */
  rows: QueueRow[]
  /** Every row matching the filter, capped or not. The count is exact (HIS-280 rule 3). */
  total: number
  /** How many matching rows are not drawn. */
  hidden: number
  /** Counts per state over every row, before the filter, so the filter chips can carry numbers. */
  counts: Record<QueuedChangeState, number>
  /** Rows stuck past {@link QUEUE_STUCK_AFTER_MS}, across the whole queue. */
  stuck: number
  /** The one notice to raise, or null when nothing has been stuck that long (rule 7). */
  stuckNotice: { count: number; oldestSeq: number; reason: QueueReason } | null
  /** The filter this view was built with, so a caller can render the active chip. */
  filter: QueueFilter
}

/** States that clear by themselves; a row in one of them is not stuck however old it is. */
const SELF_CLEARING: ReadonlySet<QueuedChangeState> = new Set<QueuedChangeState>(['sending'])

function emptyCounts(): Record<QueuedChangeState, number> {
  return Object.fromEntries(QUEUED_CHANGE_STATES.map((s) => [s, 0])) as Record<
    QueuedChangeState,
    number
  >
}

function kindOf(row: QueuedChange): QueuedChangeKind {
  return row.kind ?? 'edit'
}

function stateOf(row: QueuedChange): QueuedChangeState {
  return row.state ?? 'queued'
}

/**
 * The rows of a queue, in the order they were queued. Oldest first on purpose: the oldest row is the
 * one that blocks later edits to the same object (HIS-280 rule 4), so it is the one to look at first.
 */
export function buildQueueView(q: OfflineQueue, input: QueueViewInput = {}): QueueView {
  const now = input.now ?? Date.now()
  const filter: QueueFilter = input.filter ?? 'all'
  const limit = Math.max(0, input.limit ?? QUEUE_VIEW_LIMIT)

  const queued = q.changes.map((row) => rowFor(row, stateOf(row), null, now))
  // A refused row is a failed row: it left the pending list because the server said no, and it keeps
  // the words the server used so a report can carry them (HIS-281 rule 5).
  const refused = q.rejected.map((row) =>
    rowFor(row, 'failed', reasonForRejected(row, input, now), now),
  )
  const all = [...queued, ...refused].sort((a, b) => a.seq - b.seq)

  const counts = emptyCounts()
  for (const row of all) counts[row.state] += 1

  const matching = filter === 'all' ? all : all.filter((row) => row.state === filter)
  const rows = matching.slice(0, limit)
  const stuckRows = all.filter((row) => row.stuck)
  const oldest = stuckRows[0]

  return {
    rows,
    total: matching.length,
    hidden: Math.max(0, matching.length - rows.length),
    counts,
    stuck: stuckRows.length,
    stuckNotice:
      oldest === undefined
        ? null
        : {
            count: stuckRows.length,
            oldestSeq: oldest.seq,
            reason: oldest.reason ?? classifyQueueFailure({ text: null, online: input.online }),
          },
    filter,
  }
}

function rowFor(
  row: QueuedChange,
  state: QueuedChangeState,
  reason: QueueReason | null,
  now: number,
): QueueRow {
  const queuedAt = typeof row.queuedAt === 'number' ? row.queuedAt : null
  const ageMs = queuedAt === null ? null : Math.max(0, now - queuedAt)
  const nameRecorded = row.label !== undefined
  const label = typeof row.label === 'string' && row.label !== '' ? row.label : null
  const stuck =
    !SELF_CLEARING.has(state) && ageMs !== null && ageMs >= QUEUE_STUCK_AFTER_MS
  return {
    seq: row.seq,
    kind: kindOf(row),
    state,
    queuedAt,
    label,
    nameRecorded,
    readable: label !== null,
    reason,
    action: actionFor(state, reason),
    ageMs,
    stuck,
    bytes: row.bytes,
  }
}

/**
 * The one action a row offers. A row that is only waiting its turn offers none: a retry button on a
 * queued row is a button that does nothing but make the person doubt the queue.
 */
function actionFor(state: QueuedChangeState, reason: QueueReason | null): QueueAction | null {
  if (state === 'failed') return reason === null ? 'retry' : queueActionFor(reason.code)
  if (state === 'conflict') return 'retry'
  return null
}

function reasonForRejected(
  row: RejectedChange,
  input: QueueViewInput,
  now: number,
): QueueReason {
  // A code recorded when the row was refused wins: it was classified with the status and code the
  // failure actually had, and re-reading free text can only lose information.
  if (
    typeof row.code === 'string' &&
    QUEUE_REASON_CODES.includes(row.code as QueueReasonCode)
  ) {
    const code = row.code as QueueReasonCode
    const reason: QueueReason = { code, action: queueActionFor(code) }
    if (typeof row.errorCode === 'string') reason.errorCode = row.errorCode
    if (code === 'permission-lost' && input.workspace !== undefined) {
      reason.workspace = input.workspace
    }
    return reason
  }
  const classified = classifyQueueFailure({
    text: row.reason,
    code: row.errorCode ?? null,
    sizeBytes: row.bytes,
    limitBytes: undefined,
    online: input.online,
    workspace: input.workspace,
  })
  void now
  return classified
}

/**
 * The rows that are stuck, with the sentence and action each one needs, for a notice that names the
 * oldest row rather than a number nobody can act on.
 */
export function stuckRows(view: QueueView): QueueRow[] {
  return view.rows.filter((row) => row.stuck)
}
