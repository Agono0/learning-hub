/**
 * A block the person locks in place (DSG-15000..15001).
 *
 * A locked block keeps its text, kind and place. It still moves when the blocks around it move
 * and it is never pinned to a screen position. It takes no typing, no delete, no arrow-key move
 * and no drag, and nothing is said about why. It can be copied, and the copy lands unlocked. The
 * flag rides in block props, so no column changes. The app never locks a block by itself.
 */
import type { Block } from './tree'

export const BLOCK_LOCK_KEY = 'designer.blockLock.lock'

export const BLOCK_UNLOCK_KEY = 'designer.blockLock.unlock'

export type BlockEdit = 'type' | 'delete' | 'move' | 'drag' | 'kind' | 'text' | 'copy' | 'read'

const ALWAYS_ALLOWED: ReadonlySet<BlockEdit> = new Set(['copy', 'read'])

/** True only for an explicit flag, so nothing about a block's length or age locks it. */
export function isBlockLocked(block: Pick<Block, 'props'>): boolean {
  return block.props.locked === true
}

export function lockBlock(block: Block): Block {
  return { ...block, props: { ...block.props, locked: true } }
}

/** DSG-15000.5: unlocking needs no password and changes nothing else. */
export function unlockBlock(block: Block): Block {
  const props = { ...block.props }
  delete props.locked
  return { ...block, props }
}

/** DSG-15001: a locked block allows only reading and copying. */
export function blockAllows(block: Pick<Block, 'props'>, edit: BlockEdit): boolean {
  return !isBlockLocked(block) || ALWAYS_ALLOWED.has(edit)
}

/**
 * DSG-15001.4: a PATCH on a locked block comes back as a plain refusal. Unlocking is the one patch
 * a locked block takes, and it must carry nothing else.
 */
export function refusePatch(
  block: Pick<Block, 'props'>,
  patchKeys: readonly string[],
): { refused: false } | { refused: true; code: 'block_locked'; message: string } {
  if (!isBlockLocked(block)) return { refused: false }
  const unlockOnly = patchKeys.length === 1 && patchKeys[0] === 'locked'
  if (unlockOnly) return { refused: false }
  return { refused: true, code: 'block_locked', message: 'This block is locked.' }
}

/** DSG-15001.6: a copy of a locked block lands unlocked, with the same text and kind. */
export function copyOfBlock(block: Block, id: string): Block {
  return { ...unlockBlock(block), id }
}

/** DSG-15001.2..3: keys swallowed on a locked block without a message. */
export function lockedBlockKey(
  block: Pick<Block, 'props'>,
  event: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean },
): 'pass' | 'ignore' {
  if (!isBlockLocked(block)) return 'pass'
  const mod = event.ctrlKey === true || event.metaKey === true
  if (mod && ['c', 'a'].includes(event.key.toLowerCase())) return 'pass'
  if (event.key === 'Backspace' || event.key === 'Delete') return 'ignore'
  if (event.altKey === true && (event.key === 'ArrowUp' || event.key === 'ArrowDown'))
    return 'ignore'
  if (mod) return 'ignore'
  if (event.key.length === 1 || event.key === 'Enter') return 'ignore'
  return 'pass'
}
