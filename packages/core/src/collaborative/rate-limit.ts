/**
 * Collaboration rate limits and backpressure (spec COL-013). Pure: every function takes the time as
 * an argument, so a test advances a number instead of waiting, and the host picks the clock.
 *
 * The numbers are the spec's proposals. They are exported so one place changes them.
 *
 * Rule 8 of the spec shapes the whole file: a limit never loses data. A refused batch comes back as
 * a decision with a retry delay; the caller keeps the operations queued and asks again later.
 */
import { MAX_BATCH_BYTES, utf8Length } from './transport'

/** Batches one session may send in `SESSION_BATCH_WINDOW_MS`. */
export const SESSION_BATCH_LIMIT = 100
export const SESSION_BATCH_WINDOW_MS = 10_000
/** Cursor messages one session may send per second. */
export const SESSION_CURSOR_LIMIT = 20
export const SESSION_CURSOR_WINDOW_MS = 1_000
/** Operations one page accepts from all sessions together in `PAGE_OPS_WINDOW_MS`. */
export const PAGE_OPS_LIMIT = 1_000
export const PAGE_OPS_WINDOW_MS = 10_000
/** This many over-limit windows inside `STRIKE_WINDOW_MS` start a cool-down. */
export const STRIKES_FOR_COOLDOWN = 3
export const STRIKE_WINDOW_MS = 60_000
export const COOLDOWN_MS = 30_000
/** During a cool-down one batch per second is accepted. */
export const COOLDOWN_BATCH_INTERVAL_MS = 1_000
/**
 * Under this fraction of the batch window used, cursors flow. At or above it, cursors are dropped
 * first so the batches keep their room ("drops cursor messages first, then batches").
 */
export const CURSOR_SHED_FRACTION = 0.8

/** A count of events inside a trailing window. Old entries fall off as time moves on. */
export class SlidingWindow {
  private stamps: number[] = []

  constructor(
    readonly limit: number,
    readonly windowMs: number,
  ) {
    if (!(limit >= 1) || !(windowMs > 0))
      throw new RangeError('limit and windowMs must be positive')
  }

  private trim(now: number): void {
    const cutoff = now - this.windowMs
    let i = 0
    while (i < this.stamps.length && this.stamps[i]! <= cutoff) i += 1
    if (i > 0) this.stamps = this.stamps.slice(i)
  }

  /** Events in the window right now. */
  count(now: number, weight = 1): number {
    this.trim(now)
    return this.stamps.length * weight
  }

  /** True when `n` more events would still fit. */
  fits(now: number, n = 1): boolean {
    this.trim(now)
    return this.stamps.length + n <= this.limit
  }

  /** Record `n` events at `now`. Returns false and records nothing when they do not fit. */
  take(now: number, n = 1): boolean {
    if (!this.fits(now, n)) return false
    for (let i = 0; i < n; i += 1) this.stamps.push(now)
    return true
  }

  /** Milliseconds until `n` more events would fit, 0 if they fit now, Infinity if n exceeds the limit. */
  retryAfter(now: number, n = 1): number {
    this.trim(now)
    if (n > this.limit) return Infinity
    const overflow = this.stamps.length + n - this.limit
    if (overflow <= 0) return 0
    return Math.max(0, this.stamps[overflow - 1]! + this.windowMs - now)
  }

  /** Fraction of the limit in use, 0 to 1 (can read above 1 never: `take` refuses first). */
  usage(now: number): number {
    this.trim(now)
    return this.stamps.length / this.limit
  }
}

export type CollabBatchDecision =
  | { ok: true }
  | { ok: false; reason: 'rate_limited'; retryAfterMs: number; cooldown: boolean }
  | { ok: false; reason: 'batch_too_large'; bytes: number }

export type CursorDecision =
  { ok: true } | { ok: false; reason: 'shed' | 'cooldown' | 'rate_limited' }

export interface BatchInfo {
  /** A bulk batch (a paste of many blocks, an import) skips the batch count but not the byte cap. */
  bulk?: boolean
  /** Encoded size of the whole batch. */
  bytes: number
  /** Operations in the batch, counted against the page limit. */
  ops: number
}

/**
 * One session's limiter. The page-level limit is a separate object because it spans sessions;
 * `PageLimiter` below.
 */
export class SessionLimiter {
  private readonly batches = new SlidingWindow(SESSION_BATCH_LIMIT, SESSION_BATCH_WINDOW_MS)
  private readonly cursors = new SlidingWindow(SESSION_CURSOR_LIMIT, SESSION_CURSOR_WINDOW_MS)
  private strikes: number[] = []
  private cooldownUntil = 0
  private lastCooldownBatch = -Infinity
  private dropped = { cursors: 0, batches: 0 }

  /** True while the session is paced. The "editing is being paced" chip reads this. */
  isCoolingDown(now: number): boolean {
    return now < this.cooldownUntil
  }

  /**
   * Decide on one operation batch. A refusal never loses the operations: the caller keeps them
   * queued and retries after `retryAfterMs`.
   */
  admitBatch(
    now: number,
    info: BatchInfo,
    maxBytes: number = MAX_BATCH_BYTES,
  ): CollabBatchDecision {
    // Bulk is exempt from the count, not from the byte cap. A bulk over the cap is chunked by the
    // client (`chunkBulk`), so it never reaches here oversized.
    if (info.bytes > maxBytes) return { ok: false, reason: 'batch_too_large', bytes: info.bytes }

    if (this.isCoolingDown(now)) {
      // Bulk waits its turn too, so a noisy client cannot use bulk to skip the cool-down.
      const wait = this.lastCooldownBatch + COOLDOWN_BATCH_INTERVAL_MS - now
      if (wait > 0) {
        this.dropped.batches += 1
        return { ok: false, reason: 'rate_limited', retryAfterMs: Math.ceil(wait), cooldown: true }
      }
      this.lastCooldownBatch = now
      return { ok: true }
    }

    if (info.bulk) return { ok: true }

    if (this.batches.take(now)) return { ok: true }

    // Over the limit. Count a strike, and start a cool-down on the third inside a minute.
    this.dropped.batches += 1
    this.strikes = this.strikes.filter((t) => now - t < STRIKE_WINDOW_MS)
    this.strikes.push(now)
    if (this.strikes.length >= STRIKES_FOR_COOLDOWN) {
      this.cooldownUntil = now + COOLDOWN_MS
      this.lastCooldownBatch = now
      this.strikes = []
      return {
        ok: false,
        reason: 'rate_limited',
        retryAfterMs: COOLDOWN_BATCH_INTERVAL_MS,
        cooldown: true,
      }
    }
    return {
      ok: false,
      reason: 'rate_limited',
      retryAfterMs: this.batches.retryAfter(now),
      cooldown: false,
    }
  }

  /**
   * Decide on one cursor message. Cursors are not retried: a dropped one is simply gone, the next
   * one replaces it. They are shed before any batch is refused.
   */
  admitCursor(now: number): CursorDecision {
    if (this.isCoolingDown(now)) {
      this.dropped.cursors += 1
      return { ok: false, reason: 'cooldown' }
    }
    if (this.batches.usage(now) >= CURSOR_SHED_FRACTION) {
      this.dropped.cursors += 1
      return { ok: false, reason: 'shed' }
    }
    if (!this.cursors.take(now)) {
      this.dropped.cursors += 1
      return { ok: false, reason: 'rate_limited' }
    }
    return { ok: true }
  }

  /** Drops since the last `takeDropCounts`; the server rolls them into the page's per-minute count. */
  takeDropCounts(): { cursors: number; batches: number } {
    const out = this.dropped
    this.dropped = { cursors: 0, batches: 0 }
    return out
  }
}

export type PageDecision = { ok: true } | { ok: false; reason: 'slow_down'; retryAfterMs: number }

/**
 * The page-wide budget across every session. Over it the server does not drop the batch: it slows
 * its acknowledgement and sends `slow_down` with the delay, so the client waits and keeps its queue.
 */
export class PageLimiter {
  private readonly ops = new SlidingWindow(PAGE_OPS_LIMIT, PAGE_OPS_WINDOW_MS)
  private dropMinute = { start: 0, count: 0 }

  /** Admit `n` operations from any session. */
  admitOps(now: number, n: number): PageDecision {
    if (n > PAGE_OPS_LIMIT) {
      // A single request bigger than the whole budget could never fit. Callers chunk bulk first.
      return { ok: false, reason: 'slow_down', retryAfterMs: PAGE_OPS_WINDOW_MS }
    }
    if (this.ops.take(now, n)) return { ok: true }
    this.noteDrop(now)
    return { ok: false, reason: 'slow_down', retryAfterMs: Math.ceil(this.ops.retryAfter(now, n)) }
  }

  private noteDrop(now: number): void {
    if (now - this.dropMinute.start >= 60_000) this.dropMinute = { start: now, count: 0 }
    this.dropMinute.count += 1
  }

  /** Refusals in the current minute, for the debug panel (COL-017). */
  dropsThisMinute(now: number): number {
    return now - this.dropMinute.start >= 60_000 ? 0 : this.dropMinute.count
  }
}

/** A chunk of a bulk batch. Chunks share `bulkId`, apply in `index` order, and apply together. */
export interface BulkChunk<T> {
  bulkId: string
  index: number
  total: number
  items: T[]
  bytes: number
}

/**
 * Split a bulk batch into chunks that each fit the byte cap. Items keep their order. An item that
 * alone exceeds the cap cannot be chunked and is reported, not silently dropped.
 */
export function chunkBulk<T>(
  items: readonly T[],
  bulkId: string,
  sizeOf: (item: T) => number,
  maxBytes: number = MAX_BATCH_BYTES,
):
  | { ok: true; chunks: BulkChunk<T>[] }
  | { ok: false; error: 'op_too_large'; itemIndex: number; bytes: number } {
  const groups: { items: T[]; bytes: number }[] = []
  let current: { items: T[]; bytes: number } = { items: [], bytes: 0 }
  for (let i = 0; i < items.length; i += 1) {
    const bytes = sizeOf(items[i]!)
    if (bytes > maxBytes) return { ok: false, error: 'op_too_large', itemIndex: i, bytes }
    if (current.items.length > 0 && current.bytes + bytes > maxBytes) {
      groups.push(current)
      current = { items: [], bytes: 0 }
    }
    current.items.push(items[i]!)
    current.bytes += bytes
  }
  if (current.items.length > 0) groups.push(current)
  return {
    ok: true,
    chunks: groups.map((g, index) => ({
      bulkId,
      index,
      total: groups.length,
      items: g.items,
      bytes: g.bytes,
    })),
  }
}

/** Byte size of a string item, a convenience for `chunkBulk` over text. */
export const textSize = (s: string): number => utf8Length(s)

/**
 * Collects the chunks of one bulk batch and releases them together once every chunk has arrived, in
 * order. Until then nothing is applied, which is what makes a 500 block paste atomic. The client is
 * read-only while `isOpen` is true (rule 7).
 */
export class BulkAssembler<T> {
  private readonly parts = new Map<number, BulkChunk<T>>()
  private total: number | null = null

  constructor(readonly bulkId: string) {}

  /**
   * Add a chunk. Returns the full ordered item list when this chunk completes the batch, otherwise
   * null. A chunk for another bulk id, a repeat of an index already held, or a chunk that disagrees
   * about the total is refused.
   */
  add(
    chunk: BulkChunk<T>,
  ): { done: T[] } | { done: null } | { error: 'wrong_bulk' | 'bad_total' | 'bad_index' } {
    if (chunk.bulkId !== this.bulkId) return { error: 'wrong_bulk' }
    if (!Number.isInteger(chunk.total) || chunk.total < 1) return { error: 'bad_total' }
    if (this.total !== null && chunk.total !== this.total) return { error: 'bad_total' }
    if (!Number.isInteger(chunk.index) || chunk.index < 0 || chunk.index >= chunk.total) {
      return { error: 'bad_index' }
    }
    this.total = chunk.total
    // A repeated chunk is a retry; keep the first copy.
    if (!this.parts.has(chunk.index)) this.parts.set(chunk.index, chunk)
    if (this.parts.size < this.total) return { done: null }
    const items: T[] = []
    for (let i = 0; i < this.total; i += 1) items.push(...this.parts.get(i)!.items)
    return { done: items }
  }

  /** True from the first chunk until the last one arrives. */
  get isOpen(): boolean {
    return this.total !== null && this.parts.size < this.total
  }

  get received(): number {
    return this.parts.size
  }
}
