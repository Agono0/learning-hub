/**
 * A client session on one page: a `PageDoc`, the ops not yet sent, and the last server sequence
 * number applied. The transport is injected, so the same session runs over HTTP, a socket or a test
 * double. Nothing here sleeps or reads a clock; the host decides when to call `sync`.
 *
 * Delivery rules: ops made here are queued and sent in batches of at most 500 in the order made. A
 * failed send keeps them queued. Pulled ops apply through `PageDoc.apply`, which drops duplicates and
 * parks an op that arrives before its dependency. The server echoes our own ops back; they are
 * already seen, so they only move the sequence number forward.
 *
 * A sync that fails marks the client as away, and the next sync to return is the reconnect: before
 * it reports, it replays the server's whole log into a fresh document and compares that with its
 * own (COL-010 rule 7). When the two differ the log wins, the client takes the replayed state, and
 * the report carries the running divergence count.
 */
import { DivergenceTracker } from '../collaborative/undo'
import { MAX_OPS_PER_REQUEST } from './op-schema'
import { PageDoc, type Op } from './page-doc'

export interface PulledOps {
  ops: { seq: number; op: Op }[]
  nextAfter: number
  hasMore: boolean
}

export interface SessionTransport {
  push(ops: Op[]): Promise<void>
  pull(after: number): Promise<PulledOps>
}

/** What a reconnect found (COL-010 rule 7): whether the two states agreed, and the running count. */
export interface DivergenceReport {
  diverged: boolean
  /** Divergences this session has seen since it opened. */
  counter: number
}

export interface SyncReport {
  pushed: number
  pulled: number
  /** Ops that arrived but still wait for an op the server has not sent. */
  pending: number
  /** Set on the first sync after a failed one, which is the reconnect; null on every other sync. */
  divergence: DivergenceReport | null
}

export class CollabSession {
  private docRef: PageDoc
  private outbox: Op[] = []
  private after = 0
  /** A sync failed, so the next one to return is a reconnect and rule 7 applies to it. */
  private reconnectDue = false
  private readonly divergences = new DivergenceTracker()

  /** The document this session edits. Replaced wholesale when a reconnect takes the server state. */
  get doc(): PageDoc {
    return this.docRef
  }

  constructor(
    readonly replica: string,
    private readonly transport: SessionTransport,
    seed?: { after: number; ops: readonly Op[] },
  ) {
    this.docRef = new PageDoc(replica)
    if (seed) {
      this.doc.merge(seed.ops)
      this.after = seed.after
    }
  }

  /** Queue ops the local `PageDoc` just produced (the return value of its edit methods). */
  queue(ops: Op | readonly (Op | null)[] | null): void {
    const list = ops === null ? [] : Array.isArray(ops) ? ops : [ops as Op]
    for (const op of list) if (op) this.outbox.push(op)
  }

  get queued(): number {
    return this.outbox.length
  }

  get lastSeq(): number {
    return this.after
  }

  /** Send everything queued, then read everything the server has past our sequence number. */
  async sync(): Promise<SyncReport> {
    let pushed = 0
    let pulled = 0
    try {
      while (this.outbox.length > 0) {
        const batch = this.outbox.slice(0, MAX_OPS_PER_REQUEST)
        await this.transport.push(batch)
        this.outbox = this.outbox.slice(batch.length)
        pushed += batch.length
      }
      for (;;) {
        const page = await this.transport.pull(this.after)
        for (const { op } of page.ops) if (this.docRef.apply(op)) pulled += 1
        this.after = Math.max(this.after, page.nextAfter)
        if (!page.hasMore) break
      }
    } catch (error) {
      // A sync that failed means this client was away from the log. The next one that returns is
      // the reconnect, and that is the moment rule 7 asks the two states to agree.
      this.reconnectDue = true
      throw error
    }
    const divergence = this.reconnectDue ? await this.checkConvergence() : null
    this.reconnectDue = false
    return { pushed, pulled, pending: this.docRef.pendingCount, divergence }
  }

  /**
   * COL-010 rule 7: compare this client's document with the state the server's own log replays to.
   * They disagree when a client applied something the log does not have, or missed something it
   * does. The log is the page, so the client takes the replayed state and the counter records that
   * it happened. Ops still queued are kept: taking the server state never drops what this person
   * typed, because the next sync pushes them and they come back through the log.
   */
  async checkConvergence(): Promise<DivergenceReport> {
    const replayed = new PageDoc(this.replica)
    let after = 0
    for (;;) {
      const page = await this.transport.pull(after)
      for (const { op } of page.ops) replayed.apply(op)
      after = Math.max(after, page.nextAfter)
      if (!page.hasMore) break
    }
    const { diverged, counter } = this.divergences.check(this.docRef.toJSON(), replayed.toJSON())
    if (diverged) {
      this.docRef = replayed
      this.after = Math.max(this.after, after)
    }
    return { diverged, counter }
  }

  /** Reconnect divergences this session has seen (COL-010 rule 7). */
  get divergenceCount(): number {
    return this.divergences.counter
  }
}
