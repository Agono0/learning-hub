/**
 * Concurrent block moves and structure (COL-012).
 *
 * Moves, indents, splits and merges on one page. A move into a deleted parent lands on the former
 * parent and records a repair. A cycle is rejected on both clients. A structural op for a block the
 * client has not loaded is queued until the block loads or 30 s pass.
 */

export type StructureOp =
  | {
      kind: 'move'
      blockId: string
      parentId: string | null
      position: number
      clock: number
      deviceId: string
    }
  | { kind: 'indent'; blockId: string; clock: number; deviceId: string }
  | {
      kind: 'split'
      blockId: string
      offset: number
      newBlockId: string
      clock: number
      deviceId: string
    }
  | { kind: 'merge'; blockId: string; intoBlockId: string; clock: number; deviceId: string }

export interface BlockNode {
  id: string
  parentId: string | null
  position: number
  text?: string
  deleted?: boolean
}

export type StructureRejection = 'cycle_rejected'

export interface StructureResult {
  blocks: BlockNode[]
  repairs: string[]
  rejection?: StructureRejection
  queued?: boolean
}

/** A structural op for an unloaded block waits this long before the client refetches (rule 8). */
export const UNLOADED_TIMEOUT_MS = 30_000

/** True when `blockId` is inside `ancestorId`'s subtree. */
export function isDescendant(
  blocks: readonly BlockNode[],
  ancestorId: string,
  blockId: string,
): boolean {
  let cursor = blocks.find((b) => b.id === blockId)
  const seen = new Set<string>()
  while (cursor?.parentId) {
    if (cursor.parentId === ancestorId) return true
    if (seen.has(cursor.parentId)) return false
    seen.add(cursor.parentId)
    cursor = blocks.find((b) => b.id === cursor?.parentId)
  }
  return false
}

/** The parent a block had before it was deleted, used to repair a move into a deleted parent. */
export function formerParent(blocks: readonly BlockNode[], blockId: string): string | null {
  return blocks.find((b) => b.id === blockId)?.parentId ?? null
}

function firstVisible(blocks: readonly BlockNode[]): BlockNode | undefined {
  return blocks
    .filter((b) => !b.deleted)
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))[0]
}

/**
 * Apply one structural op. The result is a new block list; the caller replaces its state. A
 * rejection means the op must not be sent. A queued result means the block is not loaded.
 */
export function applyStructureOp(
  blocks: readonly BlockNode[],
  op: StructureOp,
  loaded: ReadonlySet<string>,
): StructureResult {
  if (!loaded.has(op.blockId)) return { blocks: [...blocks], repairs: [], queued: true }

  if (op.kind === 'move') {
    if (
      op.parentId === op.blockId ||
      (op.parentId && isDescendant(blocks, op.blockId, op.parentId))
    ) {
      return { blocks: [...blocks], repairs: [], rejection: 'cycle_rejected' }
    }
    let parentId = op.parentId
    const repairs: string[] = []
    if (parentId) {
      const parent = blocks.find((b) => b.id === parentId)
      if (!parent || parent.deleted) {
        parentId = formerParent(blocks, parentId)
        repairs.push(`moved ${op.blockId} to the former parent of ${op.parentId}`)
      }
    }
    const next = blocks.map((b) =>
      b.id === op.blockId ? { ...b, parentId, position: op.position } : b,
    )
    return { blocks: next, repairs }
  }

  if (op.kind === 'indent') {
    if (firstVisible(blocks)?.id === op.blockId) {
      return { blocks: [...blocks], repairs: [] }
    }
    const next = blocks.map((b) => (b.id === op.blockId ? { ...b, position: b.position + 0.5 } : b))
    return { blocks: next, repairs: [] }
  }

  if (op.kind === 'split') {
    const next = blocks.flatMap((b) => {
      if (b.id !== op.blockId) return [b]
      const text = b.text ?? ''
      return [
        { ...b, text: text.slice(0, op.offset) },
        {
          id: op.newBlockId,
          parentId: b.parentId,
          position: b.position + 0.5,
          text: text.slice(op.offset),
        },
      ]
    })
    return { blocks: next, repairs: [] }
  }

  const target = blocks.find((b) => b.id === op.intoBlockId)
  const source = blocks.find((b) => b.id === op.blockId)
  if (!target || !source) return { blocks: [...blocks], repairs: [] }
  const next = blocks
    .map((b) =>
      b.id === op.intoBlockId ? { ...b, text: `${b.text ?? ''}${source.text ?? ''}` } : b,
    )
    .map((b) => (b.id === op.blockId ? { ...b, deleted: true } : b))
  return { blocks: next, repairs: [`merged ${op.blockId} into ${op.intoBlockId}`] }
}

interface QueuedOp {
  op: StructureOp
  queuedAt: number
}

/** Ops that arrived before their block was loaded (rule 8). */
export class UnloadedQueue {
  private readonly byBlock = new Map<string, QueuedOp[]>()

  push(op: StructureOp, now: number): void {
    const list = this.byBlock.get(op.blockId) ?? []
    list.push({ op, queuedAt: now })
    this.byBlock.set(op.blockId, list)
  }

  /** The ops for a block that just loaded, in arrival order. */
  drain(blockId: string): StructureOp[] {
    const list = this.byBlock.get(blockId) ?? []
    this.byBlock.delete(blockId)
    return list.map((item) => item.op)
  }

  /** Ops that waited longer than 30 s; the caller refetches the page. */
  expire(now: number): StructureOp[] {
    const expired: StructureOp[] = []
    for (const [blockId, list] of this.byBlock) {
      const keep: QueuedOp[] = []
      for (const item of list) {
        if (now - item.queuedAt >= UNLOADED_TIMEOUT_MS) expired.push(item.op)
        else keep.push(item)
      }
      if (keep.length === 0) this.byBlock.delete(blockId)
      else this.byBlock.set(blockId, keep)
    }
    return expired
  }

  get size(): number {
    let total = 0
    for (const list of this.byBlock.values()) total += list.length
    return total
  }
}
