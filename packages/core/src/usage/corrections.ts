/**
 * Usage corrections and drift reports (USE-005, spec 15.3).
 *
 * A wrong count is corrected by an explicit operation that records the old
 * value, the new value, the reason and the author — never a bare update
 * (rule 1). A drift report lists meters whose recomputed value differs
 * beyond a tolerance WITHOUT correcting them, so a bug in the recompute
 * cannot corrupt every meter at once (rules 7 and 8). This module holds the
 * pure parts: the record shape, its validation, and the drift comparison.
 * The repo writes the rows.
 */

/** Who made a correction; both are distinguishable in the record (rule 2). */
export type CorrectionSource = 'support' | 'repair-job'

export interface UsageCorrectionRecord {
  workspaceId: string
  limitKey: string
  /** Window the correction applies to; null for a level meter. */
  windowStart: string | null
  oldValue: number
  newValue: number
  reason: string
  author: string
  source: CorrectionSource
  createdAt: string
}

/**
 * Validate and build a correction record. A correction without a reason or
 * an author is refused: the record exists so a later conversation can start
 * from facts (rule 9).
 */
export function buildCorrection(input: UsageCorrectionRecord): UsageCorrectionRecord {
  if (!input.reason.trim()) throw new Error('a correction needs a reason')
  if (!input.author.trim()) throw new Error('a correction needs an author')
  if (!Number.isFinite(input.oldValue) || !Number.isFinite(input.newValue)) {
    throw new Error('a correction needs finite old and new values')
  }
  if (input.newValue < 0) throw new Error('a meter cannot be corrected below zero')
  return { ...input, reason: input.reason.trim(), author: input.author.trim() }
}

export interface DriftEntry {
  limitKey: string
  /** The stored meter value. */
  stored: number
  /** What a recompute over the source records says. */
  recomputed: number
}

export interface DriftFinding extends DriftEntry {
  difference: number
}

/**
 * The drift report (rule 7): meters where |stored - recomputed| exceeds the
 * tolerance, listed for a human to act on. It writes nothing (rule 8).
 */
export function driftReport(entries: readonly DriftEntry[], tolerance = 0): DriftFinding[] {
  return entries
    .map((entry) => ({ ...entry, difference: entry.recomputed - entry.stored }))
    .filter((entry) => Math.abs(entry.difference) > tolerance)
}
