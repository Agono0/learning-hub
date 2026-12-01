/**
 * A page as the merge model sees it: an ordered list of blocks, each with text. Every change is an
 * op. Ops are plain JSON, so a host can store them, send them and replay them in any order that keeps
 * each op after the one it depends on; ops that arrive early wait until their dependency is there.
 *
 * Block order is an RGA of block ids. A move is a delete of the old position plus an insert at the new
 * one for the same block id; if two replicas move the same block, the live copy with the highest id
 * wins. A deleted block keeps its text, so an edit a peer made to it is never lost from the log.
 */
import { Rga, compareIds, idKey, type ElemId } from './rga'

export type Op =
  | { k: 'bi'; id: ElemId; after: ElemId | null; block: string }
  | { k: 'bd'; id: ElemId }
  | { k: 'ti'; block: string; id: ElemId; after: ElemId | null; ch: string }
  | { k: 'td'; block: string; id: ElemId }

export interface SerializedBlock {
  id: string
  text: string
}

const opKey = (op: Op): string =>
  op.k === 'bi' || op.k === 'ti' ? `i:${idKey(op.id)}` : `d:${op.k}:${idKey(op.id)}`

export class PageDoc {
  private readonly blocks = new Rga<string>()
  private readonly texts = new Map<string, Rga<string>>()
  private readonly seen = new Set<string>()
  private pending: Op[] = []
  private clock = 0
  readonly log: Op[] = []

  constructor(readonly replica: string) {}

  private tick(): ElemId {
    this.clock += 1
    return { c: this.clock, r: this.replica }
  }

  private text(block: string): Rga<string> {
    let t = this.texts.get(block)
    if (!t) {
      t = new Rga<string>()
      this.texts.set(block, t)
    }
    return t
  }

  private record(op: Op): Op {
    this.apply(op)
    return op
  }

  /** Visible block ids in order, after resolving concurrent moves. */
  blockIds(): string[] {
    const live = this.blocks.toArray()
    const winner = new Map<string, ElemId>()
    for (const { id, value } of live) {
      const cur = winner.get(value)
      if (!cur || compareIds(id, cur) > 0) winner.set(value, id)
    }
    return live.filter(({ id, value }) => winner.get(value) === id).map((e) => e.value)
  }

  textOf(block: string): string {
    return (
      this.texts
        .get(block)
        ?.toArray()
        .map((e) => e.value)
        .join('') ?? ''
    )
  }

  serialize(): SerializedBlock[] {
    return this.blockIds().map((id) => ({ id, text: this.textOf(id) }))
  }

  /** Canonical form: two replicas that agree produce identical strings. */
  toJSON(): string {
    return JSON.stringify(this.serialize())
  }

  // ---- local edits: each returns the op it made -------------------------------------------------

  insertBlock(index: number, block: string): Op {
    const after = index <= 0 ? null : this.afterIdOfBlockAt(index - 1)
    return this.record({ k: 'bi', id: this.tick(), after, block })
  }

  deleteBlock(index: number): Op | null {
    const entry = this.liveBlockEntries()[index]
    return entry ? this.record({ k: 'bd', id: entry.id }) : null
  }

  /** Move the block at `from` so it ends up at `to` (index among the other blocks). */
  moveBlock(from: number, to: number): Op[] {
    const entries = this.liveBlockEntries()
    const entry = entries[from]
    if (!entry) return []
    const del = this.record({ k: 'bd', id: entry.id })
    const rest = entries.filter((_, i) => i !== from)
    const clamped = Math.max(0, Math.min(to, rest.length))
    const after = clamped === 0 ? null : rest[clamped - 1]!.id
    const ins = this.record({ k: 'bi', id: this.tick(), after, block: entry.value })
    return [del, ins]
  }

  insertText(block: string, index: number, value: string): Op[] {
    const t = this.text(block)
    let after = index <= 0 ? null : t.idAt(index - 1)
    const ops: Op[] = []
    for (const ch of Array.from(value)) {
      const op = this.record({ k: 'ti', block, id: this.tick(), after, ch })
      ops.push(op)
      after = (op as { id: ElemId }).id
    }
    return ops
  }

  deleteText(block: string, index: number, length: number): Op[] {
    const t = this.text(block)
    const ids: ElemId[] = []
    for (let i = 0; i < length; i += 1) {
      const id = t.idAt(index + i)
      if (id) ids.push(id)
    }
    return ids.map((id) => this.record({ k: 'td', block, id }))
  }

  private liveBlockEntries() {
    const winners = new Set(this.blockIdsEntries().map((e) => idKey(e.id)))
    return this.blocks.toArray().filter((e) => winners.has(idKey(e.id)))
  }

  private blockIdsEntries() {
    const live = this.blocks.toArray()
    const winner = new Map<string, ElemId>()
    for (const { id, value } of live) {
      const cur = winner.get(value)
      if (!cur || compareIds(id, cur) > 0) winner.set(value, id)
    }
    return live.filter(({ id, value }) => winner.get(value) === id)
  }

  private afterIdOfBlockAt(index: number): ElemId | null {
    return this.liveBlockEntries()[index]?.id ?? null
  }

  // ---- remote ops ----------------------------------------------------------------------------

  /** Apply one op. Returns true when it changed state; false when seen, or parked until its dependency arrives. */
  apply(op: Op): boolean {
    const key = opKey(op)
    if (this.seen.has(key)) return false
    const done = this.tryApply(op)
    if (!done) {
      this.pending.push(op)
      return false
    }
    this.seen.add(key)
    this.log.push(op)
    this.clock = Math.max(this.clock, op.id.c)
    this.drainPending()
    return true
  }

  private tryApply(op: Op): boolean {
    switch (op.k) {
      case 'bi':
        return this.blocks.insert(op.id, op.after, op.block)
      case 'bd':
        return this.blocks.delete(op.id)
      case 'ti':
        return this.text(op.block).insert(op.id, op.after, op.ch)
      case 'td':
        return this.text(op.block).delete(op.id)
    }
  }

  private drainPending(): void {
    let progressed = true
    while (progressed && this.pending.length > 0) {
      progressed = false
      const waiting = this.pending
      this.pending = []
      for (const op of waiting) {
        const key = opKey(op)
        if (this.seen.has(key)) continue
        if (this.tryApply(op)) {
          this.seen.add(key)
          this.log.push(op)
          this.clock = Math.max(this.clock, op.id.c)
          progressed = true
        } else this.pending.push(op)
      }
    }
  }

  /** Ops still waiting for a dependency. A host that sees this stay above zero should ask for a resync. */
  get pendingCount(): number {
    return this.pending.length
  }

  /** Apply every op of another replica's log, in log order. */
  merge(ops: readonly Op[]): number {
    let applied = 0
    for (const op of ops) if (this.apply(op)) applied += 1
    return applied
  }
}
