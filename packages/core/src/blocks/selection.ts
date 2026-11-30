/**
 * Several blocks selected, deleted in one step and put back (DSG-15400..15402).
 *
 * The selection lives in the app while the page is open. A block added keeps the earlier ones, only
 * the blocks the person picked are marked, a page the person cannot edit selects nothing, and the
 * app never selects every block on its own. A press on empty space clears it. Deleting removes
 * every selected block, keeps a locked one and says so in one line, never deletes the page, and
 * never asks for a confirmation. Undo puts each block back in its own place with its own id.
 */
import { isBlockLocked } from './locked'
import type { Block } from './tree'

export const SELECTION_LOCKED_STAYED_KEY = 'designer.selection.lockedStayed'

export interface BlockSelection {
  /** Selected ids in the order the person picked them. */
  ids: readonly string[]
}

export const EMPTY_SELECTION: BlockSelection = { ids: [] }

/** DSG-15400.3: a page the person cannot edit never takes a selection. */
export function selectBlock(
  selection: BlockSelection,
  id: string,
  opts: { editable: boolean; extend: boolean },
): BlockSelection {
  if (!opts.editable) return EMPTY_SELECTION
  if (!opts.extend) return { ids: [id] }
  if (selection.ids.includes(id)) return selection
  return { ids: [...selection.ids, id] }
}

/** Toggle a block inside the selection, as a ctrl or cmd press does. Earlier picks stay. */
export function toggleBlock(
  selection: BlockSelection,
  id: string,
  opts: { editable: boolean },
): BlockSelection {
  if (!opts.editable) return EMPTY_SELECTION
  return selection.ids.includes(id)
    ? { ids: selection.ids.filter((x) => x !== id) }
    : { ids: [...selection.ids, id] }
}

/** DSG-15400.5: empty space clears the selection. */
export function clearSelection(): BlockSelection {
  return EMPTY_SELECTION
}

/** DSG-15400.2: only a block the person picked is marked. */
export function isSelected(selection: BlockSelection, id: string): boolean {
  return selection.ids.includes(id)
}

/** A scroll leaves the selection as it is (DSG-15400.4). */
export function onScroll(selection: BlockSelection): BlockSelection {
  return selection
}

/** Drop ids that no longer name a block on the page, so a stale id never lingers. */
export function pruneSelection(
  selection: BlockSelection,
  blocks: readonly Block[],
): BlockSelection {
  const have = new Set(blocks.map((block) => block.id))
  const ids = selection.ids.filter((id) => have.has(id))
  return ids.length === selection.ids.length ? selection : { ids }
}

export interface DeleteUndo {
  /** Each removed block with the index it stood at, in page order, so undo puts it back there. */
  removed: { block: Block; index: number }[]
}

export interface DeleteResult {
  blocks: Block[]
  deletedIds: string[]
  /** DSG-15401.4: locked blocks that stayed. The page says so in one line when this is not empty. */
  keptLockedIds: string[]
  undo: DeleteUndo
  /** The selection after a delete: only blocks that stayed because they are locked. */
  selection: BlockSelection
  /** The one line, or null. Nothing else is said after a delete (DSG-15401.7). */
  noticeKey: string | null
}

/**
 * DSG-15401: delete every selected block, keep a locked one, never touch an unselected block, even
 * one between two selected ones, and never remove the page itself.
 */
export function deleteSelection(blocks: readonly Block[], selection: BlockSelection): DeleteResult {
  const picked = new Set(selection.ids)
  const removed: DeleteUndo['removed'] = []
  const keptLockedIds: string[] = []
  const kept: Block[] = []
  blocks.forEach((block, index) => {
    if (!picked.has(block.id)) {
      kept.push(block)
    } else if (isBlockLocked(block)) {
      kept.push(block)
      keptLockedIds.push(block.id)
    } else {
      removed.push({ block, index })
    }
  })
  return {
    blocks: kept,
    deletedIds: removed.map((r) => r.block.id),
    keptLockedIds,
    undo: { removed },
    selection: { ids: keptLockedIds },
    noticeKey: keptLockedIds.length > 0 ? SELECTION_LOCKED_STAYED_KEY : null,
  }
}

/**
 * DSG-15402: put the removed blocks back at the places they stood, with their own ids, text, kind
 * and appearance, in their old order. A block already on the page is never written twice, and an
 * undo with nothing to put back changes nothing.
 */
export function undoDelete(blocks: readonly Block[], undo: DeleteUndo): Block[] {
  const next = [...blocks]
  const present = new Set(next.map((block) => block.id))
  const ordered = [...undo.removed].sort((a, b) => a.index - b.index)
  for (const { block, index } of ordered) {
    if (present.has(block.id)) continue
    next.splice(Math.min(index, next.length), 0, block)
    present.add(block.id)
  }
  return next
}
