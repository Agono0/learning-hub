/**
 * Moving one block one place with an arrow key (DSG-11700).
 *
 * A press moves the selected block a single place among its own siblings. The first block does not
 * move up and the last does not move down, so nothing wraps. Only the moved block's position key
 * changes: it takes a key between its new neighbours, so the rest of the page keeps its keys and no
 * block is renumbered. The block's content, settings and direction are untouched because only the
 * position moves. A press that arrives while a text field has the cursor, or while a key is held
 * down, never moves anything.
 */
import { between, compareSiblings, type Positioned } from './order'

export type MoveDirection = 'up' | 'down'

export interface MoveResult {
  moved: boolean
  /** The moved block's new position key, or null when it stayed put. */
  position: string | null
  /** Where the block sits after the move, among its siblings. */
  index: number
}

/** Rule 1: a held key repeats the event, and a repeat never moves a second place. */
export function shouldIgnoreKey(event: { repeat?: boolean; target?: unknown }): boolean {
  if (event.repeat === true) return true
  const target = event.target as
    { tagName?: string; isContentEditable?: boolean } | null | undefined
  const tag = target?.tagName?.toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true
  return target?.isContentEditable === true
}

/**
 * Rules 2, 3, 5 and 7: move within the page's own siblings, never past either end, and only the
 * moved block's key changes.
 */
export function moveBlock(
  siblings: readonly Positioned[],
  id: string,
  direction: MoveDirection,
): MoveResult {
  const ordered = [...siblings].sort(compareSiblings)
  const at = ordered.findIndex((sibling) => sibling.id === id)
  if (at === -1) return { moved: false, position: null, index: -1 }
  const target = direction === 'up' ? at - 1 : at + 1
  if (target < 0 || target >= ordered.length) return { moved: false, position: null, index: at }
  // In the page without the moved block, `target` is the slot it lands in: after the block
  // before it and before the block after it.
  const without = ordered.filter((sibling) => sibling.id !== id)
  const before = without[target - 1]?.position ?? null
  const after = without[target]?.position ?? null
  return { moved: true, position: between(before, after), index: target }
}
