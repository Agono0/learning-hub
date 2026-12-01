/**
 * Reading a past session's notes (spec 08 file 26, AMB-2602). Newest first
 * with offsets, searchable across notes and reflections, edited with a mark,
 * deleted with an undo window.
 */

/** Rule 4: the undo window after deleting one note. */
export const DELETE_UNDO_SECONDS = 10

export interface NoteRow {
  id: string
  sessionId: string | null
  sessionDate: string
  sessionMinutes: number
  offsetSeconds: number
  text: string
  editedAt: string | null
  /** Rule 5: a discarded session leaves its notes marked, not deleted. */
  unattached: boolean
}

/** Rule 1: newest first, each with its session date, length and offset. */
export function listNotes(rows: NoteRow[]): NoteRow[] {
  return [...rows].sort(
    (a, b) => b.sessionDate.localeCompare(a.sessionDate) || b.offsetSeconds - a.offsetSeconds,
  )
}

/** Rule 2: search covers note text and reflection text. */
export function search(
  rows: { id: string; text: string; reflection: boolean }[],
  query: string,
): { id: string; text: string; reflection: boolean; matchStart: number }[] {
  const needle = query.trim().toLowerCase()
  if (needle.length === 0) return []
  const hits: { id: string; text: string; reflection: boolean; matchStart: number }[] = []
  for (const row of rows) {
    const at = row.text.toLowerCase().indexOf(needle)
    if (at >= 0) hits.push({ ...row, matchStart: at })
  }
  return hits
}

/** Rule 3: an edit is marked with its time, never rewritten silently. */
export function edit(row: NoteRow, text: string, editedAt: string): NoteRow {
  return { ...row, text, editedAt }
}

/** Rule 4: deleting one note needs no confirmation and offers undo for ten seconds. */
export function deleteNote(elapsedSeconds: number): {
  needsConfirm: false
  undoAvailable: boolean
} {
  return { needsConfirm: false, undoAvailable: elapsedSeconds <= DELETE_UNDO_SECONDS }
}

/** Rule 5: a discarded session's notes stay, marked unattached. */
export function afterSessionDiscarded(row: NoteRow): NoteRow {
  return { ...row, sessionId: null, unattached: true }
}

/** Rules 6 and 7: never merged across sessions, exported only in a full export. */
export function mergesAcrossSessions(): false {
  return false
}

export function separateShare(): false {
  return false
}
