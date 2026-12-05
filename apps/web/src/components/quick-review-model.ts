/**
 * Pure model for the dashboard micro-review (spec 06/410): which card is on
 * screen, what its answer says and how long the learner actually took.
 */

export interface QuickCardShape {
  id: number
  front?: string
  prompt?: string
  back?: string
  content?: unknown
}

/** Best-effort answer text from what the audio repo (or older shapes) returns. */
export function backOf(card: QuickCardShape): string {
  if (typeof card.back === 'string' && card.back.trim()) return card.back
  if (card.content && typeof card.content === 'object') {
    const c = card.content as Record<string, unknown>
    if (c.basic && typeof c.basic === 'object') {
      const b = c.basic as Record<string, unknown>
      if (typeof b.back === 'string' && b.back.trim()) return b.back
    }
    if (typeof c.back === 'string' && c.back.trim()) return c.back
  }
  return ''
}

/**
 * The next card to show: the first one not yet graded in this widget. Tracking
 * graded ids (not a numeric cursor) keeps the order right when the list is
 * refetched after a grade and the graded card drops out of it.
 */
export function pickCurrent<T extends { id: number }>(
  cards: readonly T[],
  gradedIds: ReadonlySet<number>,
): T | undefined {
  return cards.find((c) => !gradedIds.has(c.id))
}

/** Position label numbers: how many are done in this sitting out of the total shown. */
export function progressOf(
  cards: readonly { id: number }[],
  gradedIds: ReadonlySet<number>,
): { position: number; total: number } {
  const remaining = cards.filter((c) => !gradedIds.has(c.id)).length
  const total = gradedIds.size + remaining
  return { position: Math.min(total, gradedIds.size + 1), total }
}

const MIN_TIME_MS = 500
const MAX_TIME_MS = 120_000

/** Real time from the card appearing to the grade, clamped to what the review API accepts. */
export function elapsedMs(shownAt: number, now: number): number {
  const raw = Math.round(now - shownAt)
  if (!Number.isFinite(raw)) return MIN_TIME_MS
  return Math.min(MAX_TIME_MS, Math.max(MIN_TIME_MS, raw))
}
