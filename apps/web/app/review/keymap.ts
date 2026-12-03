/**
 * The review session's fixed key set (spec 10.93, RVK-001). One pure resolver so the keys and the
 * on-screen buttons cannot drift apart, and so the whole map is testable without a browser.
 *
 * The set is deliberately small: space or Enter reveals, 1-4 grade, Z undoes, ? shows the reference.
 * Nothing remaps, nothing chords. The resolver answers "what would this key do", and the page runs
 * the same handlers the buttons call.
 */

export type ReviewGrade = 1 | 2 | 3 | 4

export type ReviewKeyAction =
  | { kind: 'reveal' }
  | { kind: 'grade'; grade: ReviewGrade }
  | { kind: 'undo' }
  | { kind: 'reference'; open: boolean }

export interface ReviewKeyContext {
  /** `KeyboardEvent.key`. */
  key: string
  /** The back of the card is showing. */
  revealed: boolean
  /** Delayed-feedback deck: the card is graded without seeing the answer. */
  blind: boolean
  /** Practice-engine exercise cards own their own controls. */
  exerciseCard: boolean
  /** The corrections screen owns the keyboard while it is up. */
  correctionsPending: boolean
  /** A blocking notice (idle pause, scheduling conflict) is up: keys act on nothing the learner cannot see. */
  blocked: boolean
  /** The reference overlay is open. */
  referenceOpen: boolean
  /** There is a grade to undo. */
  hasUndo: boolean
  /** Where the key landed. Text fields stand the session keys down entirely. */
  target: 'text' | 'other'
}

/**
 * Guard order matters: the overlay closes first (a learner must always be able to dismiss it), then
 * every stand-down, and only then the session keys. A key never reaches a card through a notice.
 */
export function resolveReviewKey(ctx: ReviewKeyContext): ReviewKeyAction | null {
  // Typing a 3 into an answer must never grade the card. The page handles Enter inside the field.
  if (ctx.target === 'text') return null

  if (ctx.referenceOpen) {
    return ctx.key === '?' || ctx.key === 'Escape' ? { kind: 'reference', open: false } : null
  }

  if (ctx.key === '?') return { kind: 'reference', open: true }

  if (ctx.exerciseCard || ctx.correctionsPending || ctx.blocked) return null

  if (ctx.key === ' ' || ctx.key === 'Enter') {
    return !ctx.revealed && !ctx.blind ? { kind: 'reveal' } : { kind: 'grade', grade: 3 }
  }

  // Number row and keypad both arrive as '1'-'4', so a laptop and a desktop behave alike.
  if (ctx.key === '1' || ctx.key === '2' || ctx.key === '3' || ctx.key === '4') {
    if (!ctx.revealed && !ctx.blind) return null
    return { kind: 'grade', grade: Number(ctx.key) as ReviewGrade }
  }

  // Z is the documented undo. E is kept as an alias until the editor key exists on this surface.
  if (ctx.key === 'z' || ctx.key === 'Z' || ctx.key === 'e' || ctx.key === 'E') {
    return ctx.hasUndo ? { kind: 'undo' } : null
  }

  return null
}

/** The reference overlay's rows, in the order the session uses them. */
export const REVIEW_KEY_ROWS: { keys: string; labelKey: string }[] = [
  { keys: 'space · enter', labelKey: 'l6.reviewKeys.reveal' },
  { keys: '1 · 2 · 3 · 4', labelKey: 'l6.reviewKeys.grade' },
  { keys: 'z', labelKey: 'l6.reviewKeys.undo' },
  { keys: '?', labelKey: 'l6.reviewKeys.reference' },
]
