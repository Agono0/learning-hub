/**
 * Today's plan, block by block (spec 08.05, AMB-501, AMB-505).
 *
 * The day surfaces knew which blocks the calendar moved and which it could not place, but that only
 * ever appeared as a sentence in the banner. A learner looking at their day needs the mark on the block
 * it belongs to, so this file turns `resolveConflicts` into a lookup by block id and puts the blocks in
 * the order they happen. Both are pure so the rules can be tested without a browser.
 */
import type { Conflict, PlanBlock } from '@learning-hub/core'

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
  moved: readonly { id: string; fromStartMinute: number; toStartMinute: number; overlapMinutes: number }[],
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

/** The same marks, straight from the conflicts a day's read produced. */
export function marksFromConflicts(conflicts: readonly Conflict[], unresolved: readonly string[]): Record<string, BlockConflictMark> {
  return conflictMarks(
    conflicts.map((conflict) => ({
      id: conflict.blockId,
      fromStartMinute: conflict.busy.startMinute,
      toStartMinute: conflict.busy.endMinute,
      overlapMinutes: conflict.overlapMinutes,
    })),
    unresolved,
  )
}

/** Blocks in the order they happen. A block with no start time is not part of the day and is dropped. */
export function blocksInTimeOrder<T extends Pick<PlanBlock, 'id' | 'startMinute' | 'endMinute'>>(blocks: readonly T[]): T[] {
  return blocks
    .filter((block) => Number.isFinite(block.startMinute) && Number.isFinite(block.endMinute))
    .slice()
    .sort((a, b) => a.startMinute - b.startMinute || a.endMinute - b.endMinute || a.id.localeCompare(b.id))
}

/** Minutes a block covers, never negative even when a bad row says the end comes first. */
export function blockMinutes(block: Pick<PlanBlock, 'startMinute' | 'endMinute'>): number {
  return Math.max(0, block.endMinute - block.startMinute)
}

/**
 * A minute of the day as a 24-hour clock: 555 -> "09:15", 1440 -> "24:00".
 *
 * The surfaces used to hand a minute count to the focus timer's `formatClock`, which takes seconds.
 * It read correctly only because minutes-to-hours and seconds-to-minutes are the same division; at
 * the end of the day it would have said "24:00" for the timer but "1440:00" was never a risk, the
 * intent was. This says what it means.
 */
export function formatMinuteOfDay(minute: number): string {
  if (!Number.isFinite(minute)) return '00:00'
  const clamped = Math.min(24 * 60, Math.max(0, Math.floor(minute)))
  const hours = Math.floor(clamped / 60)
  const minutes = clamped % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}
