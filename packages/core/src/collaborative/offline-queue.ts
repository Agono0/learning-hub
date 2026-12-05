/**
 * The offline edit queue (spec COL-014). Core owns the rules; the host owns the storage. The spec
 * puts the store in IndexedDB, so this file talks to a small `QueueStore` interface and never to a
 * browser API. A test passes an in-memory store, the web app passes IndexedDB.
 *
 * The queue is per page and survives a reload. It replays in local sequence order and stops at the
 * first failure. An operation older than seven days is never replayed on its own: the user is asked.
 * The numbers are the spec's proposals and are exported.
 */
import { payloadBytes } from './transport'

/** An operation older than this is held for the user to approve or discard. */
export const COLLAB_QUEUE_STALE_AFTER_MS = 7 * 24 * 60 * 60 * 1000
/** A page's queue holds at most this many operations... */
export const COLLAB_QUEUE_MAX_OPS = 5_000
/** ...or this many encoded bytes, whichever comes first. */
export const COLLAB_QUEUE_MAX_BYTES = 10 * 1024 * 1024

export interface QueuedOp<P = unknown> {
  pageId: string
  /** Local, per-page sequence number. Order of replay. */
  seq: number
  opId: string
  payload: P
  queuedAt: number
  bytes: number
  /** The block the operation targets, when it has one. Used to drop operations whose block is gone. */
  blockId?: string
}

/** What the host's storage must do. Methods may be async, so IndexedDB fits. */
export interface QueueStore<P = unknown> {
  load(pageId: string): Promise<QueuedOp<P>[]>
  /** Replace the whole stored queue for the page. Simple and atomic; the queue is small. */
  save(pageId: string, ops: readonly QueuedOp<P>[]): Promise<void>
}

export class MemoryQueueStore<P = unknown> implements QueueStore<P> {
  private readonly pages = new Map<string, QueuedOp<P>[]>()
  async load(pageId: string): Promise<QueuedOp<P>[]> {
    return (this.pages.get(pageId) ?? []).map((o) => ({ ...o }))
  }
  async save(pageId: string, ops: readonly QueuedOp<P>[]): Promise<void> {
    this.pages.set(
      pageId,
      ops.map((o) => ({ ...o })),
    )
  }
}

export type ReadOnlyReason = 'queue_full_ops' | 'queue_full_bytes'

export type EnqueueOutcome = { ok: true; op: QueuedOp } | { ok: false; readOnly: ReadOnlyReason }

/** How the user should be told about an operation held back for age. */
export interface StaleBatch<P = unknown> {
  ops: QueuedOp<P>[]
  oldestQueuedAt: number
}

export interface ReplayResult {
  /** Operations the sender accepted, in order. */
  sent: number
  /** Operations still queued, including the one that failed. */
  remaining: number
  /** Why replay stopped early, if it did. */
  stoppedAt?: { seq: number; error: string }
  /** Operations held back because they are older than `COLLAB_QUEUE_STALE_AFTER_MS`; waiting for a decision. */
  heldStale: number
  /** Operations dropped because their block no longer exists. */
  dropped: number
}

export class CollabOfflineQueue<P = unknown> {
  private ops: QueuedOp<P>[] = []
  private nextSeq = 1
  private loaded = false
  private droppedTotal = 0

  constructor(
    readonly pageId: string,
    private readonly store: QueueStore<P>,
    private readonly caps: { maxOps?: number; maxBytes?: number } = {},
  ) {}

  private get maxOps(): number {
    return this.caps.maxOps ?? COLLAB_QUEUE_MAX_OPS
  }
  private get maxBytes(): number {
    return this.caps.maxBytes ?? COLLAB_QUEUE_MAX_BYTES
  }

  /** Read the stored queue once. Call before anything else after a reload. */
  async load(): Promise<void> {
    this.ops = (await this.store.load(this.pageId)).sort((a, b) => a.seq - b.seq)
    this.nextSeq = (this.ops[this.ops.length - 1]?.seq ?? 0) + 1
    this.loaded = true
  }

  private assertLoaded(): void {
    if (!this.loaded) throw new Error('CollabOfflineQueue: call load() first')
  }

  get length(): number {
    return this.ops.length
  }

  get bytes(): number {
    return this.ops.reduce((n, o) => n + o.bytes, 0)
  }

  /** Operations dropped over the life of this object, for the review view's counter. */
  get dropped(): number {
    return this.droppedTotal
  }

  /**
   * Why the editor must be read-only, or null. At the cap the editor stops taking edits and says
   * why; the user must sync or export. The queue never silently discards to make room.
   */
  readOnlyReason(): ReadOnlyReason | null {
    if (this.ops.length >= this.maxOps) return 'queue_full_ops'
    if (this.bytes >= this.maxBytes) return 'queue_full_bytes'
    return null
  }

  /** Add an operation made while offline. Persists before it returns. */
  async push(opId: string, payload: P, now: number, blockId?: string): Promise<EnqueueOutcome> {
    this.assertLoaded()
    const bytes = payloadBytes(payload)
    const full = this.readOnlyReason()
    if (full) return { ok: false, readOnly: full }
    // An operation that would push the byte total over the cap is refused too, not squeezed in.
    if (this.bytes + bytes > this.maxBytes) return { ok: false, readOnly: 'queue_full_bytes' }
    const op: QueuedOp<P> = {
      pageId: this.pageId,
      seq: this.nextSeq,
      opId,
      payload,
      queuedAt: now,
      bytes,
      ...(blockId === undefined ? {} : { blockId }),
    }
    this.nextSeq += 1
    this.ops.push(op)
    await this.store.save(this.pageId, this.ops)
    return { ok: true, op }
  }

  /** Split the queue into what replays on its own and what waits for the user (older than 7 days). */
  partition(now: number): { fresh: QueuedOp<P>[]; stale: StaleBatch<P> | null } {
    const fresh: QueuedOp<P>[] = []
    const stale: QueuedOp<P>[] = []
    // Order matters: once one operation is stale, everything after it in seq order depends on it, so
    // replaying a younger operation ahead of an older held one would reorder the user's edits.
    let holding = false
    for (const op of this.ops) {
      if (holding || now - op.queuedAt > COLLAB_QUEUE_STALE_AFTER_MS) {
        holding = true
        stale.push(op)
      } else fresh.push(op)
    }
    return {
      fresh,
      stale: stale.length > 0 ? { ops: stale, oldestQueuedAt: stale[0]!.queuedAt } : null,
    }
  }

  /**
   * Drop queued operations whose block no longer exists, before replay. Returns how many were
   * dropped and which, so the review view can list them (rule 6).
   */
  async dropMissingBlocks(blockExists: (blockId: string) => boolean): Promise<QueuedOp<P>[]> {
    this.assertLoaded()
    const kept: QueuedOp<P>[] = []
    const gone: QueuedOp<P>[] = []
    for (const op of this.ops) {
      if (op.blockId !== undefined && !blockExists(op.blockId)) gone.push(op)
      else kept.push(op)
    }
    if (gone.length > 0) {
      this.ops = kept
      this.droppedTotal += gone.length
      await this.store.save(this.pageId, this.ops)
    }
    return gone
  }

  /**
   * Replay in order through `send`, one operation at a time, and stop at the first failure. Stale
   * operations stay queued until the user decides (`applyStale` or `discardStale`). Sent operations
   * leave the store as they are accepted, so a crash mid-replay resends at most the one in flight,
   * and the receiver dedupes that one on `opId`.
   */
  async replay(
    send: (op: QueuedOp<P>) => Promise<void>,
    now: number,
    blockExists?: (blockId: string) => boolean,
  ): Promise<ReplayResult> {
    this.assertLoaded()
    const droppedList = blockExists ? await this.dropMissingBlocks(blockExists) : []
    const { fresh, stale } = this.partition(now)
    let sent = 0
    for (const op of fresh) {
      try {
        await send(op)
      } catch (e) {
        return {
          sent,
          remaining: this.ops.length,
          stoppedAt: { seq: op.seq, error: e instanceof Error ? e.message : String(e) },
          heldStale: stale?.ops.length ?? 0,
          dropped: droppedList.length,
        }
      }
      this.ops = this.ops.filter((o) => o.seq !== op.seq)
      await this.store.save(this.pageId, this.ops)
      sent += 1
    }
    return {
      sent,
      remaining: this.ops.length,
      heldStale: stale?.ops.length ?? 0,
      dropped: droppedList.length,
    }
  }

  /** The user chose to apply the held operations. They become fresh again, in their original order. */
  async applyStale(now: number): Promise<number> {
    this.assertLoaded()
    const { stale } = this.partition(now)
    if (!stale) return 0
    // Re-stamp so the age gate does not hold them a second time.
    const seqs = new Set(stale.ops.map((o) => o.seq))
    this.ops = this.ops.map((o) => (seqs.has(o.seq) ? { ...o, queuedAt: now } : o))
    await this.store.save(this.pageId, this.ops)
    return stale.ops.length
  }

  /** The user chose to discard the held operations (and everything queued after them). */
  async discardStale(now: number): Promise<number> {
    this.assertLoaded()
    const { stale } = this.partition(now)
    if (!stale) return 0
    const seqs = new Set(stale.ops.map((o) => o.seq))
    this.ops = this.ops.filter((o) => !seqs.has(o.seq))
    this.droppedTotal += stale.ops.length
    await this.store.save(this.pageId, this.ops)
    return stale.ops.length
  }
}

/** What the sign-out and clear-site-data dialog says when a page still has queued operations. */
export interface ClearDataWarning {
  pageId: string
  operations: number
  bytes: number
}

/** One warning per page with a non-empty queue; none when everything is sent. */
export function clearDataWarnings(
  queues: readonly { pageId: string; length: number; bytes: number }[],
): ClearDataWarning[] {
  return queues
    .filter((q) => q.length > 0)
    .map((q) => ({ pageId: q.pageId, operations: q.length, bytes: q.bytes }))
}
