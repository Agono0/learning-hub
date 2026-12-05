/**
 * Sticky anchoring and moves (COL-1011). A sticky anchors to a block, never to pixels.
 */
import type { Sticky } from './model'

export interface AnchoredSticky extends Sticky {
  orphan: boolean
  /** Set only for an orphan: the sticky sits at the page top. */
  atPageTop: boolean
  /** Timestamp of the last position write, used for last-writer-wins. */
  positionAt: number
}

export function anchor(sticky: Sticky, at: number): AnchoredSticky {
  return { ...sticky, orphan: false, atPageTop: false, positionAt: at }
}

/** A block moving does not change the anchor: the sticky moves with it. */
export function onBlockMoved(sticky: AnchoredSticky): AnchoredSticky {
  return sticky
}

/**
 * When the anchored block is deleted, the sticky goes to the page top with an orphan mark.
 * Other blocks are untouched.
 */
export function onBlockDeleted(sticky: AnchoredSticky, deletedBlockId: string): AnchoredSticky {
  if (sticky.blockId !== deletedBlockId) return sticky
  return { ...sticky, orphan: true, atPageTop: true }
}

/** Dragging a sticky to another block re-anchors it and clears any orphan mark. */
export function moveTo(
  sticky: AnchoredSticky,
  targetBlockId: string,
  offset: number,
  at: number,
): AnchoredSticky {
  return { ...sticky, blockId: targetBlockId, offset, orphan: false, atPageTop: false, positionAt: at }
}

/**
 * Two members moving one sticky: the later write wins. A tie goes to the lexically larger
 * author id so every device picks the same result.
 */
export function lastWriterPosition(a: AnchoredSticky, b: AnchoredSticky): AnchoredSticky {
  if (a.positionAt !== b.positionAt) return a.positionAt > b.positionAt ? a : b
  return a.authorId >= b.authorId ? a : b
}
