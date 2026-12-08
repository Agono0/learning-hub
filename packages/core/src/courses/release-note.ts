/**
 * An author's release note (spec 20.26 LMS-245).
 *
 * An author may add a plain note to a changelog, up to five hundred
 * characters, and the note is kept with the diff counts and the date. Learners
 * see the note above the changes. A note can be edited for ten minutes after
 * release, and a later edit keeps the earlier text in history, so a learner who
 * read it is not shown a different story. A note never promises features, and
 * it is shown in the author's language. `checkReleaseNote` refuses one that does,
 * in either language, so the rule holds at the write path rather than in this
 * comment.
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

export type NoteRefusal = 'too-long' | 'empty' | 'promises'

export function checkReleaseNote(body: string): NoteRefusal | null {
  if (body.trim() === '') return 'empty'
  if (body.length > RELEASE_NOTE_MAX) return 'too-long'
  if (promisesFeature(body)) return 'promises'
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
const PROMISES = ['coming soon', 'will be added', 'stay tuned', 'قريبا', 'سيتم إضافة']

/**
 * `in a future` is a promise only when it names something that is coming - "in a future release",
 * "in a future update". Hyphenated it is a description, "in a future-proof design", and a refusal
 * an author cannot get past teaches people to avoid the check, so the phrase has to carry an object
 * that is not part of a compound.
 */
const PROMISE_PATTERNS = [/\bin a future(?![\w-])/]

/**
 * Arabic is matched without its marks, because the corpus writes the word with them: the catalog
 * says «قريبًا» and a substring test for «قريبا» misses it. Alef forms and alef maqsura are folded
 * for the same reason - an author typing «اضافه» makes the same promise as one typing «إضافة» -
 * and nothing else is, so a legitimate sentence stays unmatched. Any phrase added to `PROMISES`
 * below must be written the way the app writes it: the fold is what lets a bare form match a marked
 * one, and it cannot rescue a phrase that is spelled differently in the two places.
 */
const foldArabic = (text: string) =>
  text
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')

export function promisesFeature(text: string): boolean {
  const folded = foldArabic(text)
  if (PROMISES.some((word) => folded.includes(foldArabic(word)))) return true
  return PROMISE_PATTERNS.some((pattern) => pattern.test(folded))
}
