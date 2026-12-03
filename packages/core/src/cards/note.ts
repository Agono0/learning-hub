/**
 * A personal note on a card (spec 10.47, PNT-001 to PNT-003).
 *
 * The note is the learner's margin: one per card, plain text, private, and never part of the question
 * or the answer. It rides its own `cards.note` column and never enters `cards.content`, so no format
 * renderer reads it, no scheduling computation sees it, and no share or published page carries it.
 * The rules are here, pure and synchronous; the column lives in `@learning-hub/db` (`card-note`) and
 * the route in `apps/web/src/server/handlers/cards/[id]/note`.
 */

/**
 * Long enough for a real remark, short enough that it cannot quietly become a second card body
 * (PNT-001.1). A note that needs more than this is content, and content belongs in the card.
 */
export const NOTE_MAX_LENGTH = 500

export type NoteRefusal = 'not_text' | 'too_long'

export type NotePlan =
  { ok: true; note: string | null; cleared: boolean } | { ok: false; refusal: NoteRefusal }

/**
 * Check a note before it is stored. A blank note clears the margin rather than storing a row of
 * spaces; a note over the cap is refused, never cut, because a silently shortened note is not the
 * note the learner wrote.
 */
export function normalizeNote(value: unknown): NotePlan {
  if (value === null || value === undefined) return { ok: true, note: null, cleared: true }
  if (typeof value !== 'string') return { ok: false, refusal: 'not_text' }
  const note = value.replace(/\r\n/g, '\n').trim()
  if (note === '') return { ok: true, note: null, cleared: true }
  if ([...note].length > NOTE_MAX_LENGTH) return { ok: false, refusal: 'too_long' }
  return { ok: true, note, cleared: false }
}

/** Whether a card carries a note at all: the mark the browser and the editor show (PNT-001.3). */
export function hasNote(note: string | null | undefined): boolean {
  return typeof note === 'string' && note.trim() !== ''
}

/** Characters left, counted in code points so an emoji costs one and the count never goes negative. */
export function noteLengthLeft(note: string | null | undefined): number {
  if (typeof note !== 'string') return NOTE_MAX_LENGTH
  return Math.max(0, NOTE_MAX_LENGTH - [...note].length)
}

export type ReviewPhase = 'question' | 'answer'

/**
 * A note is never rendered during the question phase (PNT-001.2): a hint that shows itself is not a
 * note, it is a leak. After answering, the note is on demand.
 */
export function noteVisibleIn(phase: ReviewPhase): boolean {
  return phase === 'answer'
}

/** The note is the learner's own and never travels with a share or a published page (PNT-001.4). */
export function noteTravelsWithShare(): false {
  return false
}

/** Searching notes is a choice, off by default (PNT-002.3). */
export function noteSearchDefault(): false {
  return false
}

export type CopyKind = 'move' | 'copy' | 'duplicate'

/**
 * What a copy or a move does with the margin (PNT-003.1, PNT-003.2): a move always keeps it, because
 * the card is the same card; a copy or a duplicate asks once and keeps it unless the learner said no.
 */
export function copyKeepsNote(kind: CopyKind, choice?: boolean): boolean {
  if (kind === 'move') return true
  return choice !== false
}
