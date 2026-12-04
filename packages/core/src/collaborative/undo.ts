/**
 * Undo isolation and divergence detection (COL-010).
 *
 * Remote operations never enter the local undo stack, so undo after a remote edit reverses only the
 * local edit. A block locked by an in-flight IME composition buffers remote edits until composition
 * ends. On reconnect, a local state hash that differs from the replayed server hash is a divergence
 * and the client takes the server state.
 */

export interface UndoEntry {
  id: string
  blockId: string
  before: string
  after: string
  at: number
}

export type OpOrigin = 'local' | 'remote'

/** A bounded local undo stack. Remote entries are refused, never stored. */
export class UndoStack {
  private readonly entries: UndoEntry[] = []
  private readonly limit: number

  constructor(limit = 100) {
    this.limit = Math.max(1, limit)
  }

  /** Record an entry only when it was made locally. Returns false for a remote op. */
  record(entry: UndoEntry, origin: OpOrigin): boolean {
    if (origin === 'remote') return false
    this.entries.push(entry)
    if (this.entries.length > this.limit) this.entries.shift()
    return true
  }

  /** Pop the newest local entry. A remote edit never appears here. */
  undo(): UndoEntry | undefined {
    return this.entries.pop()
  }

  peek(): UndoEntry | undefined {
    return this.entries[this.entries.length - 1]
  }

  canUndo(): boolean {
    return this.entries.length > 0
  }

  clear(): void {
    this.entries.length = 0
  }

  get size(): number {
    return this.entries.length
  }

  /**
   * The stack as it stands, oldest first. A read: the surface that groups undo by block needs the
   * entries, and reading them must not pop one.
   */
  list(): readonly UndoEntry[] {
    return [...this.entries]
  }
}

/**
 * Buffers remote ops while an IME composition is in flight (rule 6). The host calls `begin` when
 * composition starts, pushes each remote op, then calls `end` and applies the returned ops in order.
 */
export class CompositionBuffer<T> {
  private composing = false
  private readonly buffered: T[] = []

  begin(): void {
    this.composing = true
  }

  /** Returns the ops to apply now. While composing, the op is buffered and nothing is returned. */
  push(op: T): T[] {
    if (this.composing) {
      this.buffered.push(op)
      return []
    }
    return [op]
  }

  /** End composition and return the buffered ops in arrival order. */
  end(): T[] {
    this.composing = false
    return this.buffered.splice(0, this.buffered.length)
  }

  get isComposing(): boolean {
    return this.composing
  }

  get bufferedCount(): number {
    return this.buffered.length
  }
}

/** Counts reconnect divergences; the client takes the server state when `diverged` is true (rule 7). */
export class DivergenceTracker {
  private count = 0

  check(localHash: string, serverHash: string): { diverged: boolean; counter: number } {
    const diverged = localHash !== serverHash
    if (diverged) this.count += 1
    return { diverged, counter: this.count }
  }

  get counter(): number {
    return this.count
  }
}
