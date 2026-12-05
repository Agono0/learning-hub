import { CompositionBuffer } from '@learning-hub/core/collaborative'

/**
 * One composition buffer per block (COL-006 rule 6).
 *
 * While a person is mid-composition - an Arabic or CJK IME is the case this exists for - remote
 * text for that block must not be written into the field: replacing the value under an active
 * composition cancels it and the person loses what they were composing. Remote text is held in the
 * block's buffer and applied in arrival order when composition ends.
 */
export class BlockCompositionGate<T> {
  private readonly buffers = new Map<string, CompositionBuffer<T>>()

  private buffer(blockId: string): CompositionBuffer<T> {
    let found = this.buffers.get(blockId)
    if (!found) {
      found = new CompositionBuffer<T>()
      this.buffers.set(blockId, found)
    }
    return found
  }

  begin(blockId: string): void {
    this.buffer(blockId).begin()
  }

  /** The items to apply now; empty while that block is composing. */
  push(blockId: string, item: T): T[] {
    return this.buffer(blockId).push(item)
  }

  /** Composition over: the held items, in arrival order, for the caller to apply. */
  end(blockId: string): T[] {
    return this.buffer(blockId).end()
  }

  isComposing(blockId: string): boolean {
    return this.buffer(blockId).isComposing
  }
}
