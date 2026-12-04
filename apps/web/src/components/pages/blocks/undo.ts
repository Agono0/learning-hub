import {
  convertBlock,
  defaultRegistry,
  deleteBlock,
  insertBlock,
  moveBlock,
  newBlockId,
  restoreBlock,
  toBlockMap,
  updateBlock,
  type Block,
  type BlockMap,
  type Runs,
} from '@learning-hub/core/blocks/index'
import { UNDO_MEMORY_BYTES } from '@learning-hub/core/history-rules/undo'
import type { BlockOp } from '@/lib/blocks-api'

/**
 * Undo and redo for the block surface (spec 02, BLK-030 to BLK-034). A step is the list of
 * operations that puts the tree back the way one user action found it. The server soft deletes, so
 * undoing an insert deletes the block and undoing that delete restores it with the same id; text,
 * props, type and position are put back from the tree as it stood before the action.
 */

export interface History {
  undo: BlockOp[][]
  redo: BlockOp[][]
}

export const HISTORY_LIMIT = 100

/**
 * The count limit alone lets a few huge steps (a pasted table, a long page restore) hold the
 * browser's memory for a hundred undos. The history rules (HIS-016) also cap the stack's size, so
 * the oldest steps go first once the stack outgrows `UNDO_MEMORY_BYTES`. The newest step is always
 * kept, so the action just taken can always be undone.
 */
export function capSteps(steps: BlockOp[][]): BlockOp[][] {
  const kept = steps.slice(-HISTORY_LIMIT)
  let bytes = 0
  let from = kept.length
  for (let i = kept.length - 1; i >= 0; i--) {
    bytes += JSON.stringify(kept[i]).length
    if (from < kept.length && bytes > UNDO_MEMORY_BYTES) break
    from = i
  }
  return kept.slice(from)
}

export function emptyHistory(): History {
  return { undo: [], redo: [] }
}

/** Give every insert an id now, so the step that undoes it can name the block. */
export function withInsertIds(ops: readonly BlockOp[]): BlockOp[] {
  return ops.map((op) => (op.kind === 'insert' && !op.id ? { ...op, id: newBlockId() } : op))
}

function liveSiblings(blocks: BlockMap, parentId: string | null): Block[] {
  return [...blocks.values()]
    .filter((b) => b.deletedAt === null && (b.parentId ?? null) === parentId)
    .sort((a, b) => (a.position < b.position ? -1 : 1))
}

function applyOp(blocks: BlockMap, op: BlockOp, pageId: string): BlockMap {
  switch (op.kind) {
    case 'insert':
      return insertBlock(defaultRegistry, blocks, {
        id: op.id ?? newBlockId(),
        pageId,
        type: op.type,
        parentId: op.parentId ?? null,
        ...(op.index !== undefined ? { index: op.index } : {}),
        ...(op.props !== undefined ? { props: op.props } : {}),
        ...(op.text !== undefined ? { text: op.text as Runs } : {}),
      }).blocks
    case 'update':
      return updateBlock(defaultRegistry, blocks, op.id, {
        ...(op.text !== undefined ? { text: op.text as Runs } : {}),
        ...(op.props !== undefined ? { props: op.props } : {}),
        ...(op.dir !== undefined ? { dir: op.dir } : {}),
      }).blocks
    case 'move':
      return moveBlock(defaultRegistry, blocks, op.id, op.parentId, op.index).blocks
    case 'convert':
      return convertBlock(defaultRegistry, blocks, op.id, op.type, op.props).blocks
    case 'delete':
      return deleteBlock(blocks, op.id).blocks
    case 'restore':
      return restoreBlock(blocks, op.id).blocks
  }
}

/**
 * The operations that undo `ops` when they were applied to `before`, in the order to send them.
 * Each op is inverted against the tree as it stands when that op runs, so a batch that touches one
 * block twice (a split edits a block and inserts after it) unwinds correctly. An op the model
 * would refuse is skipped in the simulation: the server refuses it too, so nothing changed.
 */
export function invertOps(before: readonly Block[], ops: readonly BlockOp[]): BlockOp[] {
  let tree: BlockMap = toBlockMap(before)
  const pageId = before[0]?.pageId ?? ''
  const inverse: BlockOp[] = []
  for (const op of ops) {
    const prev = 'id' in op && op.id !== undefined ? tree.get(op.id) : undefined
    let undoOp: BlockOp | null = null
    switch (op.kind) {
      case 'insert':
        if (op.id) undoOp = { kind: 'delete', id: op.id }
        break
      case 'update':
        if (prev)
          undoOp = {
            kind: 'update',
            id: op.id,
            ...(op.text !== undefined ? { text: prev.text as { t: string }[] } : {}),
            ...(op.props !== undefined ? { props: prev.props } : {}),
            ...(op.dir !== undefined ? { dir: prev.dir ?? 'auto' } : {}),
          }
        break
      case 'move':
        if (prev) {
          const parentId = prev.parentId ?? null
          const index = liveSiblings(tree, parentId).findIndex((b) => b.id === prev.id)
          undoOp = { kind: 'move', id: op.id, parentId, index: Math.max(0, index) }
        }
        break
      case 'convert':
        if (prev) undoOp = { kind: 'convert', id: op.id, type: prev.type, props: prev.props }
        break
      case 'delete':
        undoOp = { kind: 'restore', id: op.id }
        break
      case 'restore':
        undoOp = { kind: 'delete', id: op.id }
        break
    }
    let next: BlockMap
    try {
      next = applyOp(tree, op, pageId)
    } catch {
      continue
    }
    tree = next
    if (undoOp) inverse.push(undoOp)
  }
  return inverse.reverse()
}

/** Record a finished user action: its undo step goes on the stack and redo is forgotten. */
export function recordStep(history: History, step: BlockOp[]): History {
  if (step.length === 0) return history
  return { undo: capSteps([...history.undo, step]), redo: [] }
}

/**
 * Take the step to run for undo (or redo). The caller sends `step`, then calls `settle` with the
 * tree it ran against so the opposite stack gets the step that reverses it.
 */
export function takeStep(
  history: History,
  direction: 'undo' | 'redo',
): { step: BlockOp[]; rest: History } | null {
  const stack = direction === 'undo' ? history.undo : history.redo
  const step = stack[stack.length - 1]
  if (!step) return null
  const popped = stack.slice(0, -1)
  return {
    step,
    rest: direction === 'undo' ? { ...history, undo: popped } : { ...history, redo: popped },
  }
}

export function settleStep(
  history: History,
  direction: 'undo' | 'redo',
  reverse: BlockOp[],
): History {
  if (reverse.length === 0) return history
  return direction === 'undo'
    ? { ...history, redo: capSteps([...history.redo, reverse]) }
    : { ...history, undo: capSteps([...history.undo, reverse]) }
}
