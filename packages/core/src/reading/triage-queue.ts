/**
 * The highlight triage queue (spec 18.03, ANN-006).
 *
 * Triage is a different task from reading a list. The list is for finding something; the queue is for
 * deciding, one highlight at a time, without the rest of the page competing for attention. What makes the
 * queue work is that it never loses your place: a decision moves forward, a skip moves forward without
 * deciding, and going back is allowed because a mis-key is not a commitment.
 *
 * Everything here is pure and index-based, so the screen owns no rules and the rules can be tested without
 * a browser. The queue is built from what the server returned: ids are deduplicated, highlights with no
 * text are dropped (there is nothing to decide about an empty string), and the length is capped so a
 * thousand-highlight source does not try to be one sitting.
 */

/** The most highlights one sitting offers (ANN-006). */
export const MAX_TRIAGE_QUEUE = 50

/** What a person can do with the highlight in front of them. */
export type TriageDecision = 'keep' | 'discard' | 'skip'

export interface TriageQueueItem {
  id: number
  /** The highlight's own text; empty strings are dropped when the queue is built. */
  text: string
  /** Where it came from, for the line under the text. */
  sourceTitle?: string | null
}

/** Build the queue: dedupe, drop empty highlights, cap the length, keep the server's order. */
export function buildTriageQueue(
  items: readonly TriageQueueItem[],
  limit: number = MAX_TRIAGE_QUEUE,
): TriageQueueItem[] {
  const seen = new Set<number>()
  const out: TriageQueueItem[] = []
  for (const item of items) {
    if (out.length >= limit) break
    // Ids are the API's positive integers; a 0 or a fraction is not a highlight to decide about.
    if (!Number.isInteger(item.id) || item.id <= 0 || seen.has(item.id)) continue
    if (typeof item.text !== 'string' || item.text.trim() === '') continue
    seen.add(item.id)
    out.push(item)
  }
  return out
}

/** The highlight in front of the person, or null when the sitting is over. */
export function currentItem(
  queue: readonly TriageQueueItem[],
  index: number,
): TriageQueueItem | null {
  return queue[index] ?? null
}

export interface TriageProgress {
  /** 1-based position, or 0 when there is nothing in front. */
  position: number
  total: number
  /** How many are still undecided, counting the one in front. */
  remaining: number
  /** 0 to 100, for a bar that never claims more than it has done. */
  percent: number
}

/** Where the person is, counted in decisions rather than in list positions. */
export function triageProgress(
  queue: readonly TriageQueueItem[],
  index: number,
  decided: number,
): TriageProgress {
  const total = queue.length
  if (total === 0) return { position: 0, total: 0, remaining: 0, percent: 0 }
  const position = Math.min(index + 1, total)
  const remaining = Math.max(total - decided, 0)
  return {
    position,
    total,
    remaining,
    percent: Math.round((Math.min(decided, total) / total) * 100),
  }
}

export interface TriageStep {
  /** Where to show next; equal to the queue length when the sitting is done. */
  index: number
  /** How many decisions have been made after this step. */
  decided: number
}

/**
 * Take one decision. A keep or a discard counts as a decision; a skip does not, because the person chose
 * not to decide yet and the progress bar must not claim otherwise.
 */
export function applyDecision(
  queue: readonly TriageQueueItem[],
  index: number,
  decided: number,
  action: TriageDecision,
): TriageStep {
  const next = index + 1
  return {
    index: Math.min(next, queue.length),
    decided: action === 'skip' ? decided : decided + 1,
  }
}

/** Step back one highlight, without taking a decision back: the decision is the server's to undo. */
export function stepBack(queue: readonly TriageQueueItem[], index: number): number {
  return Math.max(index - 1, 0)
}

/** True when the sitting has nothing left to show. */
export function isFinished(queue: readonly TriageQueueItem[], index: number): boolean {
  return index >= queue.length
}

/**
 * The keyboard a triage screen offers. One letter per decision, no modifier, because the whole point of
 * the queue is that a person can decide without moving their hands off the keys they are already on.
 */
export function keyToAction(key: string): TriageDecision | 'back' | null {
  switch (key.toLowerCase()) {
    case 'k':
      return 'keep'
    case 'd':
      return 'discard'
    case 's':
      return 'skip'
    case 'backspace':
    case 'arrowleft':
      return 'back'
    default:
      return null
  }
}
