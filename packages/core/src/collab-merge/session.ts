/**
 * A client session on one page: a `PageDoc`, the ops not yet sent, and the last server sequence
 * number applied. The transport is injected, so the same session runs over HTTP, a socket or a test
 * double. Nothing here sleeps or reads a clock; the host decides when to call `sync`.
 *
 * Delivery rules: ops made here are queued and sent in batches of at most 500 in the order made. A
 * failed send keeps them queued. Pulled ops apply through `PageDoc.apply`, which drops duplicates and
 * parks an op that arrives before its dependency. The server echoes our own ops back; they are
 * already seen, so they only move the sequence number forward.
 */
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

export interface SyncReport {
  pushed: number
  pulled: number
  /** Ops that arrived but still wait for an op the server has not sent. */
  pending: number
}

export class CollabSession {
  readonly doc: PageDoc
  private outbox: Op[] = []
  private after = 0

  constructor(
    readonly replica: string,
    private readonly transport: SessionTransport,
    seed?: { after: number; ops: readonly Op[] },
  ) {
    this.doc = new PageDoc(replica)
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
    while (this.outbox.length > 0) {
      const batch = this.outbox.slice(0, MAX_OPS_PER_REQUEST)
      await this.transport.push(batch)
      this.outbox = this.outbox.slice(batch.length)
      pushed += batch.length
    }
    let pulled = 0
    for (;;) {
      const page = await this.transport.pull(this.after)
      for (const { op } of page.ops) if (this.doc.apply(op)) pulled += 1
      this.after = Math.max(this.after, page.nextAfter)
      if (!page.hasMore) break
    }
    return { pushed, pulled, pending: this.doc.pendingCount }
  }
}
