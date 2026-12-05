/**
 * Quote with comment (spec 18.44 QTA-003). The quoted text and the reader's own words stay apart.
 */

import { normalizeArabic } from '../i18n/arabic-text'

export interface ExcerptNote {
  excerptId: string
  /** Rule 4: read only. Nothing here can change it. */
  readonly text: string
  /** Rule 2: the reader's comment, editable. */
  comment: string
}

/** Rule 2: the comment is the only editable field. */
export function setComment(note: ExcerptNote, comment: string): ExcerptNote {
  return { excerptId: note.excerptId, text: note.text, comment }
}

/** Rule 3: an export marks which part is quoted and which is the reader's. */
export function markedForExport(note: ExcerptNote): { quoted: string; note: string } {
  return { quoted: note.text, note: note.comment }
}

/** Rule 5: search covers both fields, folded so Arabic spelling variants match. */
export function matchesNote(note: ExcerptNote, query: string): boolean {
  const needle = normalizeArabic(query.trim())
  if (needle === '') return true
  return (
    normalizeArabic(note.text).includes(needle) || normalizeArabic(note.comment).includes(needle)
  )
}
