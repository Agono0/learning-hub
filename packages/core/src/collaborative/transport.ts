/**
 * Collaboration operation transport (spec COL-005). Pure: no I/O, no clock, no random. The host owns
 * the socket and the storage; this file owns the arithmetic of batching, acknowledgement, duplicate
 * suppression, resume and backpressure.
 *
 * Every number below is the spec's own proposal (COL-005, from 09-collab-sync-ai/01-collaboration-core.md,
 * recorded in docs/spec-inventory.md). They are exported so a host can read them and a test can pin them, not because they are
 * settled. Change them here, in one place.
 *
 * Delivery model: at-least-once. The sender keeps an operation until a cumulative acknowledgement
 * covers its sequence number. The receiver drops an operation id it has already seen. Applying is
 * therefore idempotent even when a client resends after a timeout.
 */

/** CollabEnvelope version this build speaks. An unknown version is refused, never retried. */
export const TRANSPORT_ENVELOPE_VERSION = 1
/** A batch holds at most this many operations. */
export const MAX_BATCH_OPS = 50
/** A batch holds at most this many encoded bytes (UTF-8), except a single operation that alone fits. */
export const MAX_BATCH_BYTES = 16 * 1024
/** One operation over this many encoded bytes is refused with `op_too_large` and must be split. */
export const MAX_OP_BYTES = 16 * 1024
/** The receiver remembers this many operation ids per session. */
export const DEDUPE_WINDOW = 1000
/** A replay backlog longer than this is answered with a snapshot instead. */
export const REPLAY_SNAPSHOT_THRESHOLD = 500
/** Queued outbound bytes at or above this pause sending. */
export const OUTBOUND_PAUSE_BYTES = 2 * 1024 * 1024
/** A paused queue resumes once it drains below this many bytes. */
export const OUTBOUND_RESUME_BYTES = 512 * 1024

/** Reasons the transport refuses something. Strings are part of the wire contract. */
export type CollabTransportError =
  'op_too_large' | 'unsupported_envelope' | 'forbidden' | 'duplicate'

/**
 * Encoded size of a string in UTF-8 bytes. Arabic letters cost two bytes each, so an Arabic
 * operation reaches the cap sooner than a Latin one of the same length. Counted by hand so the
 * result is the same in a browser, a worker and Node.
 */
export function utf8Length(text: string): number {
  let bytes = 0
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i)
    if (c < 0x80) bytes += 1
    else if (c < 0x800) bytes += 2
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length) {
      const d = text.charCodeAt(i + 1)
      if (d >= 0xdc00 && d <= 0xdfff) {
        bytes += 4
        i += 1
      } else bytes += 3
    } else bytes += 3
  }
  return bytes
}

/** Encoded size of a payload as the JSON that goes on the wire. */
export function payloadBytes(payload: unknown): number {
  const json = JSON.stringify(payload)
  return json === undefined ? 0 : utf8Length(json)
}

/** One operation on the wire. `seq` is per session and rises by one for each operation queued. */
export interface CollabEnvelope<P = unknown> {
  v: number
  /** Client-generated id, unique across the session. The receiver dedupes on it. */
  opId: string
  seq: number
  payload: P
  /** Size in encoded bytes, computed once when queued. */
  bytes: number
}

/** The check a receiver runs on the version field before it reads anything else. */
export function checkEnvelopeVersion(v: unknown): 'ok' | 'unsupported_envelope' {
  return v === TRANSPORT_ENVELOPE_VERSION ? 'ok' : 'unsupported_envelope'
}

export type CollabEnqueueResult<P> =
  { ok: true; envelope: CollabEnvelope<P> } | { ok: false; error: 'op_too_large'; bytes: number }

export interface OutboundQueueOptions {
  maxBatchOps?: number
  maxBatchBytes?: number
  maxOpBytes?: number
  pauseBytes?: number
  resumeBytes?: number
  /** First sequence number to hand out minus one. A resumed session passes its last used seq. */
  startSeq?: number
}

/**
 * The sender's side. Operations wait here from the moment they are made until a cumulative ack
 * covers them. `nextBatch` never removes anything: a batch that fails to send is simply offered
 * again, in the same order.
 */
export class OutboundQueue<P = unknown> {
  private items: CollabEnvelope<P>[] = []
  private nextSeq: number
  private queuedBytes = 0
  private paused = false
  private ackedThrough: number
  private readonly maxBatchOps: number
  private readonly maxBatchBytes: number
  private readonly maxOpBytes: number
  private readonly pauseBytes: number
  private readonly resumeBytes: number

  constructor(
    private readonly sessionId: string,
    opts: OutboundQueueOptions = {},
  ) {
    this.maxBatchOps = opts.maxBatchOps ?? MAX_BATCH_OPS
    this.maxBatchBytes = opts.maxBatchBytes ?? MAX_BATCH_BYTES
    this.maxOpBytes = opts.maxOpBytes ?? MAX_OP_BYTES
    this.pauseBytes = opts.pauseBytes ?? OUTBOUND_PAUSE_BYTES
    this.resumeBytes = opts.resumeBytes ?? OUTBOUND_RESUME_BYTES
    if (this.resumeBytes >= this.pauseBytes) {
      throw new RangeError('resumeBytes must be below pauseBytes, or the queue would flap')
    }
    this.nextSeq = (opts.startSeq ?? 0) + 1
    this.ackedThrough = opts.startSeq ?? 0
  }

  /** Queue one payload. Refused when its encoded size is over the single-operation cap. */
  enqueue(payload: P): CollabEnqueueResult<P> {
    const bytes = payloadBytes(payload)
    if (bytes > this.maxOpBytes) return { ok: false, error: 'op_too_large', bytes }
    const seq = this.nextSeq
    this.nextSeq += 1
    const envelope: CollabEnvelope<P> = {
      v: TRANSPORT_ENVELOPE_VERSION,
      opId: `${this.sessionId}:${seq}`,
      seq,
      payload,
      bytes,
    }
    this.items.push(envelope)
    this.queuedBytes += bytes
    if (this.queuedBytes >= this.pauseBytes) this.paused = true
    return { ok: true, envelope }
  }

  /**
   * Queue a payload that may be too large, splitting it with the caller's `split` until every piece
   * fits. `split` returns at least two smaller pieces or null when the payload cannot be divided.
   * Nothing is queued when any piece cannot fit: a half-sent edit is worse than a refused one.
   */
  enqueueSplit(
    payload: P,
    split: (p: P) => readonly P[] | null,
  ):
    | { ok: true; envelopes: CollabEnvelope<P>[] }
    | { ok: false; error: 'op_too_large'; bytes: number } {
    const pieces: P[] = []
    const stack: P[] = [payload]
    while (stack.length > 0) {
      const next = stack.shift() as P
      const bytes = payloadBytes(next)
      if (bytes <= this.maxOpBytes) {
        pieces.push(next)
        continue
      }
      const parts = split(next)
      // Pieces that are not smaller than the whole would split forever.
      if (!parts || parts.length < 2 || parts.some((p) => payloadBytes(p) >= bytes)) {
        return { ok: false, error: 'op_too_large', bytes }
      }
      stack.unshift(...parts)
    }
    const envelopes: CollabEnvelope<P>[] = []
    for (const piece of pieces) {
      const r = this.enqueue(piece)
      if (!r.ok) return r
      envelopes.push(r.envelope)
    }
    return { ok: true, envelopes }
  }

  /**
   * The next batch to send, in order, or an empty array when paused or empty. A batch stops at the
   * operation count cap or the byte cap, whichever comes first; the first operation is always
   * taken, because `enqueue` already guarantees one operation fits alone.
   */
  nextBatch(): CollabEnvelope<P>[] {
    if (this.paused && this.queuedBytes >= this.resumeBytes) return []
    if (this.paused) this.paused = false
    const batch: CollabEnvelope<P>[] = []
    let bytes = 0
    for (const item of this.items) {
      if (batch.length >= this.maxBatchOps) break
      if (batch.length > 0 && bytes + item.bytes > this.maxBatchBytes) break
      batch.push(item)
      bytes += item.bytes
    }
    return batch
  }

  /**
   * Cumulative acknowledgement: everything up to and including `seq` was applied. An ack older than
   * one already seen is ignored, so a delayed packet cannot move the queue backwards. Returns how
   * many operations it released.
   */
  ack(seq: number): number {
    if (!Number.isFinite(seq) || seq <= this.ackedThrough) return 0
    this.ackedThrough = Math.min(seq, this.nextSeq - 1)
    let released = 0
    while (this.items.length > 0 && this.items[0]!.seq <= this.ackedThrough) {
      this.queuedBytes -= this.items[0]!.bytes
      this.items.shift()
      released += 1
    }
    if (this.paused && this.queuedBytes < this.resumeBytes) this.paused = false
    return released
  }

  /**
   * What to resend after a reconnect. The server reports the last sequence it applied; anything the
   * queue still holds above it goes again, in the original order. Resending is safe because the
   * receiver dedupes on `opId`.
   */
  resumeFrom(serverAck: number): CollabEnvelope<P>[] {
    this.ack(serverAck)
    return [...this.items]
  }

  get length(): number {
    return this.items.length
  }

  get bytesQueued(): number {
    return this.queuedBytes
  }

  get lastAcked(): number {
    return this.ackedThrough
  }

  get lastSeq(): number {
    return this.nextSeq - 1
  }

  /** True while sending is paused for backpressure: the "changes waiting" chip reads this. */
  get isPaused(): boolean {
    return this.paused
  }
}

/**
 * The receiver's duplicate filter: a fixed window of the most recent operation ids. Once an id has
 * left the window a very late duplicate would be accepted again, which is why the window is paired
 * with a per-session sequence check by hosts that keep one.
 */
export class InboundWindow {
  private readonly seen = new Set<string>()
  private readonly order: string[] = []
  private head = 0
  private contiguousSeq: number
  private readonly ahead = new Set<number>()

  /** `startSeq` is the last sequence already applied before this object existed (a resumed session). */
  constructor(
    private readonly capacity: number = DEDUPE_WINDOW,
    startSeq = 0,
  ) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new RangeError('capacity must be >= 1')
    this.contiguousSeq = startSeq
  }

  /**
   * Note that sequence number `seq` was applied. The contiguous mark moves up while the next number
   * is present, so an operation that arrives out of order is acknowledged as soon as the gap fills.
   */
  markApplied(seq: number): void {
    if (!Number.isInteger(seq) || seq <= this.contiguousSeq) return
    this.ahead.add(seq)
    while (this.ahead.delete(this.contiguousSeq + 1)) this.contiguousSeq += 1
  }

  /** Highest sequence number such that it and everything below it was applied: the value to ack. */
  get contiguous(): number {
    return this.contiguousSeq
  }

  /** True the first time an id is seen, false for a duplicate. */
  accept(opId: string): boolean {
    if (this.seen.has(opId)) return false
    this.seen.add(opId)
    this.order.push(opId)
    if (this.order.length - this.head > this.capacity) {
      this.seen.delete(this.order[this.head]!)
      this.head += 1
      // Keep the backing array from growing without bound.
      if (this.head > this.capacity) {
        this.order.splice(0, this.head)
        this.head = 0
      }
    }
    return true
  }

  has(opId: string): boolean {
    return this.seen.has(opId)
  }

  get size(): number {
    return this.seen.size
  }
}

/**
 * Apply a batch once. Returns the operations that were new, in order, and the highest sequence
 * number the receiver can now acknowledge. A gap in sequence numbers holds the acknowledgement at the
 * last contiguous operation, because an ack of N promises that everything up to N was applied. The
 * window remembers operations that arrived early, so the ack jumps forward when the gap fills.
 * A batch with an unknown envelope version is refused whole and applies nothing.
 */
export function applyBatch<P>(
  window: InboundWindow,
  batch: readonly CollabEnvelope<P>[],
): {
  fresh: CollabEnvelope<P>[]
  duplicates: number
  ackThrough: number
  refused?: CollabTransportError
} {
  for (const env of batch) {
    if (checkEnvelopeVersion(env.v) !== 'ok') {
      return {
        fresh: [],
        duplicates: 0,
        ackThrough: window.contiguous,
        refused: 'unsupported_envelope',
      }
    }
  }
  const fresh: CollabEnvelope<P>[] = []
  let duplicates = 0
  for (const env of batch) {
    if (window.accept(env.opId)) {
      fresh.push(env)
      window.markApplied(env.seq)
    } else duplicates += 1
  }
  return { fresh, duplicates, ackThrough: window.contiguous }
}

export type ReplayPlan =
  | { kind: 'current' }
  | { kind: 'replay'; from: number; count: number }
  | { kind: 'snapshot'; reason: 'backlog' | 'ahead' | 'unknown_position' }

/**
 * What the server sends a client that reconnects with `clientAck`. `ringStart` is the oldest
 * sequence number the server still holds in its replay ring, `serverSeq` the newest. A client behind
 * the ring, or ahead of the server, or with a nonsense position, gets a snapshot.
 */
export function planReplay(
  clientAck: number,
  serverSeq: number,
  ringStart: number,
  threshold: number = REPLAY_SNAPSHOT_THRESHOLD,
): ReplayPlan {
  if (!Number.isInteger(clientAck) || clientAck < 0) {
    return { kind: 'snapshot', reason: 'unknown_position' }
  }
  if (clientAck > serverSeq) return { kind: 'snapshot', reason: 'ahead' }
  if (clientAck === serverSeq) return { kind: 'current' }
  // The first operation the client is missing is clientAck + 1; it must still be in the ring.
  if (clientAck + 1 < ringStart) return { kind: 'snapshot', reason: 'backlog' }
  const count = serverSeq - clientAck
  if (count > threshold) return { kind: 'snapshot', reason: 'backlog' }
  return { kind: 'replay', from: clientAck + 1, count }
}

export type SendFailure =
  | { retry: false; reason: 'forbidden' | 'unsupported_envelope' | 'op_too_large' }
  | { retry: true; afterMs: number }

/**
 * Decide what a failed send means. 403 (the session lost access) and an unknown envelope are final:
 * retrying would loop. A size error means the client must split, not resend. Everything else is a
 * transient failure that backs off, doubling from `baseMs` up to `maxMs`.
 */
export function classifySendFailure(
  status: number | 'network',
  attempt: number,
  retryAfterMs?: number,
  baseMs = 500,
  maxMs = 30_000,
): SendFailure {
  if (status === 403) return { retry: false, reason: 'forbidden' }
  if (status === 426) return { retry: false, reason: 'unsupported_envelope' }
  if (status === 413) return { retry: false, reason: 'op_too_large' }
  if (typeof retryAfterMs === 'number' && retryAfterMs >= 0) {
    return { retry: true, afterMs: Math.min(retryAfterMs, maxMs) }
  }
  const exp = Math.min(maxMs, baseMs * 2 ** Math.max(0, Math.min(attempt, 20)))
  return { retry: true, afterMs: exp }
}
