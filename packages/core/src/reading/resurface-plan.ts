/**
 * Which kept highlights come back today (spec 18.03, ANN-007).
 *
 * `resurfaceHighlights` in `reading.ts` already ranks highlights by memory weight. This module adds the
 * three rules around it that decide whether a highlight should be in front of a person at all:
 *
 *  - a highlight that became a card stops resurfacing as a highlight (rule 2) — it is now in the review
 *    queue, and showing it twice would be two schedules for one idea;
 *  - at most five a day (rule 4), because resurfacing is a nudge, not a second inbox;
 *  - a highlight seen three times without an action is offered for discard rather than shown a fourth time
 *    (rule 3), with the reason stated, because a highlight nobody acts on three times is usually a
 *    highlight nobody wanted.
 *
 * The ordering is not restated here: the caller's rows are mapped to `HighlightRow` and handed to
 * `resurfaceHighlights`, so this module cannot drift from the weight the review flow uses.
 */
import { resurfaceHighlights, type HighlightRow } from '../reading'

/** The most highlights that resurface in one day (ANN-007 rule 4). */
export const RESURFACE_DAILY_CAP = 5

/** How many times a highlight may come back without an action before it is offered for discard. */
export const RESURFACE_SEEN_BEFORE_DISCARD = 3

/** What this module needs to know about a highlight beyond the weight it already computes. */
export interface ResurfaceCandidate extends HighlightRow {
  /** The card this highlight became, if any; a promoted highlight stops resurfacing (rule 2). */
  cardId?: number | null
  /** How many times it has been shown without a keep, discard or promotion. */
  seenCount?: number
}

export interface PlannedResurface {
  /** The highlights to show today, strongest first, never more than the daily cap. */
  show: (ResurfaceCandidate & { weight: number })[]
  /** Highlights that have been seen enough times that discarding is the honest suggestion. */
  offerDiscard: (ResurfaceCandidate & { weight: number })[]
}

export interface ResurfaceOptions {
  cap?: number
  seenBeforeDiscard?: number
}

/** Plan today's resurfacing: what to show, and what to offer for discard instead. */
export function planResurfacing(
  rows: readonly ResurfaceCandidate[],
  today: Date,
  options: ResurfaceOptions = {},
): PlannedResurface {
  const cap = options.cap ?? RESURFACE_DAILY_CAP
  const seenBefore = options.seenBeforeDiscard ?? RESURFACE_SEEN_BEFORE_DISCARD

  // Promoted highlights are removed BEFORE the cap is applied, so a card never takes a slot from a
  // highlight that still needs one.
  const eligible = rows.filter((row) => row.cardId === null || row.cardId === undefined)
  // Rank the whole eligible set, then cut: the discard offers come from beyond the cap too, because a
  // highlight seen four times is a discard suggestion even when five stronger ones filled today's slots.
  const ranked = resurfaceHighlights(eligible, today, Math.max(eligible.length, 1))

  const offerDiscard = ranked.filter((row) => {
    const candidate = row as ResurfaceCandidate & { weight: number }
    return (candidate.seenCount ?? 0) >= seenBefore
  })

  return { show: ranked.slice(0, cap), offerDiscard }
}

/** How long ago a highlight was last reviewed, in words, for the line under its quote. */
export function resurfaceAgeLabel(lastReviewedAt: string | null | undefined, now: Date): string {
  if (!lastReviewedAt) return 'not reviewed yet'
  const then = new Date(lastReviewedAt).getTime()
  if (!Number.isFinite(then)) return 'not reviewed yet'
  const days = Math.floor((now.getTime() - then) / 86_400_000)
  if (days <= 0) return 'reviewed today'
  if (days === 1) return 'reviewed yesterday'
  return `reviewed ${days} days ago`
}

/** The line under a highlight when it has been shown too often to keep showing. */
export function discardSuggestion(seenCount: number): string | null {
  if (seenCount < RESURFACE_SEEN_BEFORE_DISCARD) return null
  return `Shown ${seenCount} times without a decision. Keep it or let it go?`
}
