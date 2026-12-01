/**
 * Learner feedback on a unit, and the author's inbox (spec 20.22 LMS-216..220).
 *
 * A learner sends a short note about a unit to its author: plain text up to a
 * thousand characters, marked unclear, error or suggestion, attached to the
 * unit and to the edition the learner was on. A note is stored locally first
 * and sent when the connection returns, and the learner can withdraw it until
 * the author reads it. The author sees only notes on courses they own, grouped
 * by unit with the newest first, marks one read, and may reply once, to that
 * learner only. A learner's name reaches the author only when the learner chose
 * to share it, so anonymous is the default. Notes on one unit and kind are
 * listed together, and an author can merge several into one issue; merging
 * keeps every note, closing never deletes one, and a fix tells each learner
 * once. Feedback is never a rating: there is no star, score or rank for a
 * course or an author, and the counts are the author's alone.
 *
 * Pure: the caller stores notes, replies and issues.
 */

export const FEEDBACK_NOTE_MAX = 1000
export const KINDS = ['unclear', 'error', 'suggestion'] as const
export type NoteKind = (typeof KINDS)[number]

export type NoteState = 'pending' | 'sent' | 'read' | 'withdrawn'

export interface Note {
  id: string
  unitId: string
  /** The course edition the learner was reading. */
  edition: string
  learnerId: string
  kind: NoteKind
  body: string
  state: NoteState
  at: number
  /** The learner chose to show their name; anonymous is the default. */
  shareName?: boolean
  readAt?: number
}

export type FeedbackNoteRefusal = 'too-long' | 'unknown-kind' | 'empty'

export function checkFeedbackNote(input: {
  kind: string
  body: string
}): FeedbackNoteRefusal | null {
  if (!(KINDS as readonly string[]).includes(input.kind)) return 'unknown-kind'
  if (input.body.trim() === '') return 'empty'
  if (input.body.length > FEEDBACK_NOTE_MAX) return 'too-long'
  return null
}

/** The count shown beside a refused note, so the learner knows how far over it is. */
export function lengthStatement(body: string): string {
  return `${body.length} of ${FEEDBACK_NOTE_MAX} characters`
}

/** A note is written locally first and sent when the connection returns. */
export function createFeedbackNote(input: {
  id: string
  unitId: string
  edition: string
  learnerId: string
  kind: NoteKind
  body: string
  at: number
  shareName?: boolean
}): Note {
  return {
    id: input.id,
    unitId: input.unitId,
    edition: input.edition,
    learnerId: input.learnerId,
    kind: input.kind,
    body: input.body,
    state: 'pending',
    at: input.at,
    shareName: input.shareName ?? false,
  }
}

/** Withdrawing is allowed until the author has read the note. */
export function withdrawNote(
  note: Note,
): { ok: true; note: Note } | { ok: false; refused: 'already-read' } {
  if (note.state === 'read') return { ok: false, refused: 'already-read' }
  return { ok: true, note: { ...note, state: 'withdrawn' } }
}

export function markRead(note: Note, at: number): Note {
  return { ...note, state: 'read', readAt: at }
}

export interface Reply {
  noteId: string
  authorId: string
  body: string
  at: number
}

/** A reply goes to the learner who wrote the note and nobody else. */
export function reply(input: {
  note: Note
  authorId: string
  body: string
  at: number
}): Reply | null {
  if (input.body.trim() === '' || input.body.length > FEEDBACK_NOTE_MAX) return null
  return { noteId: input.note.id, authorId: input.authorId, body: input.body, at: input.at }
}

export interface InboxGroup {
  unitId: string
  count: number
  unread: number
  notes: Note[]
}

/** Only notes on the author's own courses, grouped by unit, newest first inside each. */
export function inbox(input: {
  notes: readonly Note[]
  authorCourseIds: readonly string[]
  courseIdOfUnit: (unitId: string) => string | null
}): InboxGroup[] {
  const mine = input.notes.filter((note) => {
    const courseId = input.courseIdOfUnit(note.unitId)
    return (
      courseId !== null && input.authorCourseIds.includes(courseId) && note.state !== 'withdrawn'
    )
  })
  const byUnit = new Map<string, Note[]>()
  for (const note of mine) {
    const list = byUnit.get(note.unitId) ?? []
    list.push(note)
    byUnit.set(note.unitId, list)
  }
  return [...byUnit.entries()].map(([unitId, notes]) => {
    const sorted = [...notes].sort((a, b) => b.at - a.at)
    return {
      unitId,
      count: sorted.length,
      unread: sorted.filter((n) => n.state !== 'read').length,
      notes: sorted,
    }
  })
}

/** What the author may see of the person who wrote a note. */
export function authorSees(note: Note): { learnerId: string } | { anonymous: true } {
  return note.shareName ? { learnerId: note.learnerId } : { anonymous: true }
}

export interface Issue {
  id: string
  unitId: string
  kind: NoteKind
  edition: string
  noteIds: string[]
  state: 'open' | 'closed'
  reason?: string
}

/** Notes on one unit, kind and edition are listed together without any model. */
export function groupNotes(notes: readonly Note[]): Issue[] {
  const groups = new Map<string, Note[]>()
  for (const note of notes) {
    const key = `${note.unitId}:${note.kind}:${note.edition}`
    const list = groups.get(key) ?? []
    list.push(note)
    groups.set(key, list)
  }
  return [...groups.entries()].map(([key, list]) => {
    const [unitId, kind, edition] = key.split(':') as [string, NoteKind, string]
    return { id: key, unitId, kind, edition, noteIds: list.map((n) => n.id), state: 'open' }
  })
}

/** Merging keeps every note: the issue holds all of them, none is dropped. */
export function mergeNotes(issue: Issue, noteIds: readonly string[]): Issue {
  return { ...issue, noteIds: [...new Set([...issue.noteIds, ...noteIds])] }
}

/** Closing records a reason and never deletes the notes. */
export function closeIssue(
  issue: Issue,
  reason: string,
  notes: readonly Note[],
): { issue: Issue; kept: number } {
  return {
    issue: { ...issue, state: 'closed', reason },
    kept: notes.filter((n) => issue.noteIds.includes(n.id)).length,
  }
}

/** One message per learner when the fix ships, never one per note. */
export function fixMessages(issue: Issue, notes: readonly Note[]): { learnerId: string }[] {
  const learners = notes.filter((n) => issue.noteIds.includes(n.id)).map((n) => n.learnerId)
  return [...new Set(learners)].map((learnerId) => ({ learnerId }))
}

/** There is no rating: this is the only aggregate the author gets, and it is theirs alone. */
export function noteCounts(notes: readonly Note[]): { byKind: Record<NoteKind, number> } {
  const byKind: Record<NoteKind, number> = { unclear: 0, error: 0, suggestion: 0 }
  for (const note of notes) byKind[note.kind] += 1
  return { byKind }
}
