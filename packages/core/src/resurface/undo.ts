/**
 * Keep, discard and passive seen (spec 18.68 HLX-002).
 *
 * The strength changes are `triageUpdate` and `resurfaceSeen` in `reading.ts`.
 * What this module adds is the part a reader notices: discard is undoable for
 * ten seconds and the undo puts back exactly what was there, and a highlight
 * only counts as seen once it has been on screen long enough to be read.
 */

import type { HighlightRow } from '../reading'

/** Rule 5: below this the row was scrolled past, not read. */
export const SEEN_MIN_MS = 3_000
/** Rule 4: how long the undo offer stands. */
export const UNDO_WINDOW_MS = 10_000

export interface Snapshot {
  id: number
  strength: number
  triaged: 0 | 1 | 2
  lastReviewedAt: string | null
}

export interface UndoOffer {
  before: Snapshot
  expiresAt: number
}

export function snapshot(row: HighlightRow): Snapshot {
  return {
    id: row.id,
    strength: row.strength,
    triaged: row.triaged,
    lastReviewedAt: row.lastReviewedAt ?? null,
  }
}

/** Rule 4: discard asks nothing and offers the way back instead. */
export function discardOffer(before: Snapshot, now: number): UndoOffer {
  return { before, expiresAt: now + UNDO_WINDOW_MS }
}

/**
 * Rule 4: undo restores the old strength, triage and review time exactly, so a
 * discard that was a mistake leaves no trace in the numbers. After the window
 * the offer is gone, and the row is recoverable from the library instead.
 */
export function undoDiscard(offer: UndoOffer, now: number): Snapshot | null {
  return now <= offer.expiresAt ? { ...offer.before } : null
}

/** Rule 5: a highlight counts as seen only after it was on screen for the threshold. */
export function countsAsSeen(visibleMs: number): boolean {
  return visibleMs >= SEEN_MIN_MS
}

/**
 * Rule 6: the three writes go in one call, and a failed write leaves the item
 * in the queue rather than pretending it was handled.
 */
export function settle<T extends { id: number }>(
  queue: T[],
  id: number,
  result: 'ok' | 'failed',
): T[] {
  if (result === 'failed') return queue
  return queue.filter((item) => item.id !== id)
}

/** Rule 7: the announcement after a decision. */
export function announced(decision: 'keep' | 'discard'): string {
  return decision === 'keep' ? 'l7d.resurface.kept' : 'l7d.resurface.discarded'
}
