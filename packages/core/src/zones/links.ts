/** ZNE-005: a region links to a note, and deleting the note does not leave a dead link. The rows are changed by the db repo; these are the rules it applies. */
import type { Region } from './types'

/** The most notes one region may link to, so a region row and its list stay readable (ZNE-005 rule 3). */
export const MAX_NOTES_PER_REGION = 20

export type NoteLinkError = 'bad_note_id' | 'note_limit'

const NOTE_ID_RE = /^[1-9][0-9]{0,15}$/

/** Notes are numbered in the database; a link names one by that number, as text. */
export function isNoteId(value: unknown): value is string {
  return typeof value === 'string' && NOTE_ID_RE.test(value)
}

/** Checks a link before it is stored. Linking a note already linked is not an error: it changes nothing. */
export function checkNoteLink(region: Region, noteId: string): NoteLinkError | null {
  if (!isNoteId(noteId)) return 'bad_note_id'
  if (!region.noteIds.includes(noteId) && region.noteIds.length >= MAX_NOTES_PER_REGION)
    return 'note_limit'
  return null
}

/** The note ids a region holds that are not in `existing`: what a delete left behind (ZNE-005 rule 2). */
export function deadNoteIds(region: Region, existing: ReadonlySet<string>): string[] {
  return region.noteIds.filter((n) => !existing.has(n))
}
