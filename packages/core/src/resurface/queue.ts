/**
 * Daily highlight queue (spec 18.68 HLX-001).
 *
 * The weights themselves are `resurfaceHighlights` in `reading.ts`; this module
 * owns the two things the screen needs around it: the queue is built once a day
 * and then fixed, so reviewing does not reshuffle what is left, and each row
 * carries a sentence the reader can understand instead of a weight.
 */

import { resurfaceHighlights, type HighlightRow } from '../reading'

export interface QueueItem {
  id: number
  text: string
  sourceId: number
  weight: number
}

export interface DailyQueue {
  /** Day key the queue was built for, in the reader's zone. */
  day: string
  items: QueueItem[]
}

/**
 * Rule 5: the first open of the day builds the queue and later opens that day
 * return it untouched. Rebuilding on every open would let a review move the
 * rows under the reader's finger.
 */
export function buildDailyQueue(
  existing: DailyQueue | null,
  day: string,
  rows: HighlightRow[],
  today: Date,
  limit = 10,
): DailyQueue {
  if (existing && existing.day === day) return existing
  const picked = resurfaceHighlights(rows, today, limit)
  return {
    day,
    items: picked.map((row) => ({
      id: row.id,
      text: row.text,
      sourceId: row.sourceId,
      weight: row.weight,
    })),
  }
}

export interface Sentence {
  key: string
  params: Record<string, string>
}

const DAY_MS = 86_400_000

/**
 * Rule 6: the reason a row is here, in days since the reader last saw it. The
 * weight never appears: it is a number the reader cannot act on.
 */
export function explain(item: { lastReviewedAt?: string | null }, today: Date): Sentence {
  const last = item.lastReviewedAt ? Date.parse(item.lastReviewedAt) : Number.NaN
  if (!Number.isFinite(last)) return { key: 'l7d.resurface.explainNew', params: {} }
  const days = Math.max(0, Math.floor((today.getTime() - last) / DAY_MS))
  if (days === 0) return { key: 'l7d.resurface.explainToday', params: {} }
  if (days === 1) return { key: 'l7d.resurface.explainOne', params: {} }
  return { key: 'l7d.resurface.explain', params: { days: String(days) } }
}

/** Rule 7: an empty queue is a normal day, and it offers the library rather than a blank screen. */
export function emptyState(): { key: string; action: string } {
  return { key: 'l7d.resurface.empty', action: 'l7d.resurface.openLibrary' }
}
