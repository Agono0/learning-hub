/**
 * Who made a mark (spec 18/36 CMT-003).
 *
 * A shared review names its reviewers, and each one gets a color. The color never carries the
 * meaning on its own: every chip draws the name beside it, and the color's own name is a catalog
 * key, so a reader who cannot separate two colors still knows whose comment it is.
 *
 * A mark keeps a copy of the name it was written under. Renaming a reviewer therefore changes the
 * marks they write next and leaves the ones already written alone, which is what a review that was
 * quoted, exported or discussed keeps meaning. A guest has no name to show, so a guest reviewer is
 * refused rather than drawn as "guest 2".
 */

export const REVIEWER_COLORS = ['amber', 'teal', 'violet', 'rose', 'sky', 'lime'] as const

export type ReviewerColor = (typeof REVIEWER_COLORS)[number]

export interface Reviewer {
  id: string
  name: string
  color: ReviewerColor
  /** Guests are recorded so a caller can refuse them; a reviewer that exists is never a guest. */
  guest: boolean
}

/** The name a mark was written under, frozen at the moment the mark was made. */
export interface MarkAuthor {
  reviewerId: string
  name: string
  color: ReviewerColor
}

export type AddReviewerResult =
  | { ok: true; reviewers: Reviewer[]; reviewer: Reviewer }
  | { ok: false; reason: 'empty-name' | 'unnamed-guest' | 'duplicate-id' }

/** The color's own name, so a chip can label it instead of relying on the swatch. */
export function colorLabelKey(color: ReviewerColor): string {
  return `review.reviewer.color.${color}`
}

/** The color with the fewest reviewers; ties go to the earliest slot, so the choice is stable. */
export function pickColor(existing: readonly Reviewer[]): ReviewerColor {
  const used = new Map<ReviewerColor, number>()
  for (const color of REVIEWER_COLORS) used.set(color, 0)
  for (const reviewer of existing) used.set(reviewer.color, (used.get(reviewer.color) ?? 0) + 1)
  let best: ReviewerColor = REVIEWER_COLORS[0]
  for (const color of REVIEWER_COLORS) {
    if ((used.get(color) ?? 0) < (used.get(best) ?? 0)) best = color
  }
  return best
}

export function addReviewer(
  existing: readonly Reviewer[],
  input: { id: string; name: string; guest?: boolean },
): AddReviewerResult {
  const name = input.name.trim()
  if (input.guest) return { ok: false, reason: 'unnamed-guest' }
  if (!name) return { ok: false, reason: 'empty-name' }
  if (existing.some((reviewer) => reviewer.id === input.id)) {
    return { ok: false, reason: 'duplicate-id' }
  }
  const reviewer: Reviewer = { id: input.id, name, color: pickColor(existing), guest: false }
  return { ok: true, reviewers: [...existing, reviewer], reviewer }
}

export type RenameResult =
  { ok: true; reviewers: Reviewer[] } | { ok: false; reason: 'empty-name' | 'unknown-reviewer' }

/** Rename changes future marks only: marks carry their own copy of the name (see {@link attribute}). */
export function renameReviewer(
  reviewers: readonly Reviewer[],
  id: string,
  name: string,
): RenameResult {
  const trimmed = name.trim()
  if (!trimmed) return { ok: false, reason: 'empty-name' }
  if (!reviewers.some((reviewer) => reviewer.id === id)) {
    return { ok: false, reason: 'unknown-reviewer' }
  }
  return {
    ok: true,
    reviewers: reviewers.map((reviewer) =>
      reviewer.id === id ? { ...reviewer, name: trimmed } : reviewer,
    ),
  }
}

/** The author snapshot a new mark stores. */
export function attribute(reviewer: Reviewer): MarkAuthor {
  return { reviewerId: reviewer.id, name: reviewer.name, color: reviewer.color }
}

export interface DisplayedAuthor {
  reviewerId: string
  /** Null in a private review, where the name is not shown at all. */
  name: string | null
  color: ReviewerColor
  colorLabel: string
}

/**
 * What a mark shows as its author. A shared review names the reviewer; a private one keeps the
 * color, which is what tells one person's marks apart on a document only they read, and drops the
 * name.
 */
export function displayedAuthor(author: MarkAuthor, opts: { shared: boolean }): DisplayedAuthor {
  return {
    reviewerId: author.reviewerId,
    name: opts.shared ? author.name : null,
    color: author.color,
    colorLabel: colorLabelKey(author.color),
  }
}
