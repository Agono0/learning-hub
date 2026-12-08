/**
 * Today's plan, block by block (spec 08.05, AMB-501, AMB-505).
 *
 * The day surfaces knew which blocks the calendar moved and which it could not place, but that only
 * ever appeared as a sentence in the banner. A learner looking at their day needs the mark on the block
 * it belongs to, so this file turns `resolveConflicts` into a lookup by block id and puts the blocks in
 * the order they happen. Both are pure so the rules can be tested without a browser.
 */
import type { PlannerBlock } from '@learning-hub/core/planner/conflicts'

/** What happened to one block: it moved, or it could not be placed. Absent means it stayed put. */
export interface BlockConflictMark {
  blockId: string
  kind: 'moved' | 'unresolved'
  /** Only on a move: where it was and where it went, in minutes from midnight. */
  fromStartMinute?: number
  toStartMinute?: number
  /** Only on a move: how much busy time it overlapped before it was moved. */
  overlapMinutes?: number
}

/**
 * A mark per block, keyed by block id. A block that both moved and had a leftover conflict is a move:
 * the move is what the learner sees, and the unresolved list is for blocks that could not move at all.
 */
export function conflictMarks(
  moved: readonly {
    id: string
    fromStartMinute: number
    toStartMinute: number
    overlapMinutes: number
  }[],
  unresolved: readonly string[],
): Record<string, BlockConflictMark> {
  const marks: Record<string, BlockConflictMark> = {}
  for (const move of moved) {
    marks[move.id] = {
      blockId: move.id,
      kind: 'moved',
      fromStartMinute: move.fromStartMinute,
      toStartMinute: move.toStartMinute,
      overlapMinutes: move.overlapMinutes,
    }
  }
  for (const id of unresolved) {
    if (marks[id]) continue
    marks[id] = { blockId: id, kind: 'unresolved' }
  }
  return marks
}

/** Blocks in the order they happen. A block with no start time is not part of the day and is dropped. */
export function blocksInTimeOrder<T extends Pick<PlannerBlock, 'id' | 'startMinute' | 'endMinute'>>(
  blocks: readonly T[],
): T[] {
  return blocks
    .filter((block) => Number.isFinite(block.startMinute) && Number.isFinite(block.endMinute))
    .slice()
    .sort(
      (a, b) =>
        a.startMinute - b.startMinute || a.endMinute - b.endMinute || a.id.localeCompare(b.id),
    )
}

/** Minutes a block covers, never negative even when a bad row says the end comes first. */
export function blockMinutes(block: Pick<PlannerBlock, 'startMinute' | 'endMinute'>): number {
  return Math.max(0, block.endMinute - block.startMinute)
}
