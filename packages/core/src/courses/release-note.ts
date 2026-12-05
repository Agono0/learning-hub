/**
 * An author's release note (spec 20.26 LMS-245).
 *
 * An author may add a plain note to a changelog, up to five hundred
 * characters, and the note is kept with the diff counts and the date. Learners
 * see the note above the changes. A note can be edited for ten minutes after
 * release, and a later edit keeps the earlier text in history, so a learner who
 * read it is not shown a different story. A note never promises features, and
 * it is shown in the author's language.
 *
 * Pure: the caller stores notes and their history.
 */

export const RELEASE_NOTE_MAX = 500
export const EDIT_WINDOW_MS = 10 * 60 * 1000

export interface ReleaseNote {
  courseId: string
  edition: string
  body: string
  locale: 'en' | 'ar'
  at: number
  /** Earlier texts, oldest first, so an edit does not erase what was read. */
  history: { body: string; at: number }[]
}

export type NoteRefusal = 'too-long' | 'empty'

export function checkReleaseNote(body: string): NoteRefusal | null {
  if (body.trim() === '') return 'empty'
  if (body.length > RELEASE_NOTE_MAX) return 'too-long'
  return null
}

export function createNote(input: {
  courseId: string
  edition: string
  body: string
  locale: 'en' | 'ar'
  at: number
}): ReleaseNote {
  return { ...input, history: [] }
}

/** An edit inside the window replaces the text and pushes the old one into history. */
export function editNote(
  note: ReleaseNote,
  body: string,
  at: number,
):
  { ok: true; note: ReleaseNote } | { ok: false; refused: 'too-long' | 'empty' | 'window-closed' } {
  const check = checkReleaseNote(body)
  if (check) return { ok: false, refused: check }
  if (at - note.at > EDIT_WINDOW_MS) return { ok: false, refused: 'window-closed' }
  return {
    ok: true,
    note: { ...note, body, at, history: [...note.history, { body: note.body, at: note.at }] },
  }
}

/** The note sits above the changes, in the author's language. */
export function noteBlock(note: ReleaseNote): { text: string; above: 'changes' } {
  return { text: note.body, above: 'changes' }
}

/** Words that turn a note into a promise about work that does not exist yet. */
const PROMISES = [
  'coming soon',
  'will be added',
  'stay tuned',
  'in a future',
  'قريبا',
  'سيتم إضافة',
]

export function promisesFeature(text: string): boolean {
  const lower = text.toLowerCase()
  return PROMISES.some((word) => lower.includes(word))
}
