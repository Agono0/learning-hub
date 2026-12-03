/**
 * Learning HUB: a card's last reviews (spec 10.14 STC-003).
 *
 * The card info panel answers "what happened to this card" from `revlog`, the same append-only
 * table the statistics read, so the list and the retention figures can never disagree. Nothing
 * here writes: an undo is a session action and lives in `revlog_undos`, which this module reads
 * only to mark a row, never to remove it. A history that quietly drops undone reviews would
 * describe a card that had a smoother life than it did.
 *
 * Two facts are taken from the row as recorded rather than recomputed:
 * - the interval before a review is `elapsedDays`, the one after is `scheduledDays`;
 * - the time spent is `timeMs`, and a zero is shown as "not recorded" instead of "0s", because a
 *   review that says it took no time is a missing measurement, not a fast one.
 *
 * Ratings are 1 to 4 (Again, Hard, Good, Easy) across the scheduler, but the column is a plain
 * integer. A row outside that range is shown with no grade word rather than guessed into one:
 * a wrong word here would be the app inventing a review.
 */

/** How many reviews the panel shows before it offers to load more. */
export const HISTORY_PAGE_SIZE = 20

/** The largest page a caller may ask for, so a URL cannot turn into a full table read. */
export const HISTORY_MAX_LIMIT = 100

export type GradeWord = 'again' | 'hard' | 'good' | 'easy'

/** One `revlog` row, as the database stores it. */
export interface ReviewEvent {
  id: number
  rating: number
  /** The card's state before this review (0 new, 1 learning, 2 review, 3 relearning). */
  state: number
  /** Days since the previous review: the interval this review ended. */
  elapsedDays: number
  /** The interval this review scheduled, in days. */
  scheduledDays: number
  /** Milliseconds spent answering, as recorded. */
  timeMs: number
  /** ISO timestamp. */
  reviewedAt: string
}

export interface HistoryRow {
  id: number
  reviewedAt: string
  rating: number
  /** The grade as a word, or null when the recorded rating is outside 1 to 4. */
  grade: GradeWord | null
  stateBefore: number
  intervalBeforeDays: number
  intervalAfterDays: number
  /** Milliseconds spent, or null when the row recorded none. */
  timeMs: number | null
  undone: boolean
}

/** The word for a rating, or null when the row does not hold one of the four grades. */
export function gradeWord(rating: number): GradeWord | null {
  if (rating === 1) return 'again'
  if (rating === 2) return 'hard'
  if (rating === 3) return 'good'
  if (rating === 4) return 'easy'
  return null
}

/** Clamp a requested page to something a single read should return. */
export function historyPage(limit?: number, offset?: number): { limit: number; offset: number } {
  const rawLimit = Number.isFinite(limit) ? Math.floor(limit as number) : HISTORY_PAGE_SIZE
  const rawOffset = Number.isFinite(offset) ? Math.floor(offset as number) : 0
  return {
    limit: Math.min(HISTORY_MAX_LIMIT, Math.max(1, rawLimit)),
    offset: Math.max(0, rawOffset),
  }
}

/**
 * The rows to show, newest first, with undone reviews kept and marked.
 *
 * Ordering is by `reviewedAt` and then by id, because two reviews of the same card can share a
 * timestamp to the millisecond when a session answers twice quickly, and the id is the only
 * stable tie-break the table has.
 */
export function buildHistory(
  events: readonly ReviewEvent[],
  undoneIds: ReadonlySet<number>,
  page: { limit?: number; offset?: number } = {},
): HistoryRow[] {
  const { limit, offset } = historyPage(page.limit, page.offset)
  const ordered = [...events].sort((a, b) => {
    if (a.reviewedAt === b.reviewedAt) return b.id - a.id
    return a.reviewedAt < b.reviewedAt ? 1 : -1
  })
  return ordered.slice(offset, offset + limit).map((event) => ({
    id: event.id,
    reviewedAt: event.reviewedAt,
    rating: event.rating,
    grade: gradeWord(event.rating),
    stateBefore: event.state,
    intervalBeforeDays: event.elapsedDays,
    intervalAfterDays: event.scheduledDays,
    timeMs: event.timeMs > 0 ? event.timeMs : null,
    undone: undoneIds.has(event.id),
  }))
}

/** Whether there is another page after this one. */
export function historyHasMore(total: number, offset: number, limit: number): boolean {
  return offset + limit < total
}

/**
 * The shape of the card's life so far, for the one-line summary above the list.
 *
 * It counts what the rows say and nothing else: no retention figure, no prediction. Those belong
 * to the statistics panel, which reads the same table with its own rules.
 */
export function summarizeHistory(rows: readonly HistoryRow[]): {
  reviews: number
  undone: number
  medianTimeMs: number | null
} {
  const times = rows
    .map((row) => row.timeMs)
    .filter((ms): ms is number => ms !== null)
    .sort((a, b) => a - b)
  const middle = Math.floor(times.length / 2)
  const medianTimeMs =
    times.length === 0
      ? null
      : times.length % 2 === 1
        ? times[middle]!
        : (times[middle - 1]! + times[middle]!) / 2
  return {
    reviews: rows.length,
    undone: rows.filter((row) => row.undone).length,
    medianTimeMs,
  }
}
