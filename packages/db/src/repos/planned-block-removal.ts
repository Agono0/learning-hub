/**
 * Removing one planned block (spec 19.2 PLN-110, 19.24 PLN-323).
 *
 * `planned-blocks.ts` replaces a whole range in one transaction and deletes a whole day, which is
 * what placing a plan and discarding one need. Neither removes a single block, so a block that was
 * imported - or one the learner simply does not want - had no way out: the day-level delete takes
 * its neighbours with it and the range replace rebuilds from the weekly template, putting it back.
 * This is that one row.
 *
 * What it deliberately does not do:
 * - it does not touch session records. A focus session on the block keeps `block_id`, which is what
 *   makes its seconds read as unassigned for the day (`unassignedSecondsByDay`); the write-back
 *   route already documents that a deleted block answers 404 and is not recreated.
 * - it does not rewrite the day. The other blocks of that day keep their times, their status and
 *   their seconds, because nothing here reads or writes them.
 *
 * The row's day comes back with it so a caller can tell the reader which day changed without a
 * second read, and an id that is already gone answers null rather than throwing: two tabs showing
 * the same day is a normal way to reach this.
 */
import { and, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { plannedBlocks } from '../schema'
import { blockSeatOf, type PlannedBlockSeat } from './planned-blocks'

/** The block that went, as much of it as a caller needs to refresh the day it belonged to. */
export interface RemovedPlannedBlock {
  id: number
  /** The learner's own day key the block sat on. */
  date: string
}

/**
 * Delete one planned block by id. Returns the removed row's id and day, or null when no block has
 * that id (already removed, or never existed) - in which case nothing is written.
 */
export function removePlannedBlock(
  id: number,
  opts: { db?: LearningHubDB; seat?: PlannedBlockSeat } = {},
): RemovedPlannedBlock | null {
  const db = opts.db ?? getDb()
  const seat = opts.seat ?? { learnerId: null }
  // The id is the client's; the seat is what makes the row theirs (#8209). A block that belongs to
  // another seat answers null, the same answer an id that never existed gets.
  const row = db
    .select({ id: plannedBlocks.id, date: plannedBlocks.date })
    .from(plannedBlocks)
    .where(and(eq(plannedBlocks.id, id), blockSeatOf(seat)))
    .get()
  if (!row) return null
  db.delete(plannedBlocks)
    .where(and(eq(plannedBlocks.id, id), blockSeatOf(seat)))
    .run()
  return { id: row.id, date: row.date }
}
