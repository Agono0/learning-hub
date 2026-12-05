/**
 * Reports on voice notes (COL-694). A report hides the note from non-editors until reviewed.
 */

export interface ReportableNote {
  id: string
  authorId: string
  hidden: boolean
  authorNotifiedAboutHide: boolean
}

export function reportNote(note: ReportableNote): ReportableNote {
  return { ...note, hidden: true }
}

/** Editors see hidden notes; everyone else does not. */
export function visibleTo(note: ReportableNote, viewerRole: string): boolean {
  if (!note.hidden) return true
  return viewerRole === 'editor' || viewerRole === 'owner'
}

/** The author is told once, the first time a note is hidden. */
export function authorNoticeAfterHide(note: ReportableNote): {
  note: ReportableNote
  notify: boolean
} {
  if (!note.hidden || note.authorNotifiedAboutHide) return { note, notify: false }
  return { note: { ...note, authorNotifiedAboutHide: true }, notify: true }
}

export function restoreNote(note: ReportableNote, actorRole: string): ReportableNote {
  if (actorRole !== 'editor' && actorRole !== 'owner') return note
  return { ...note, hidden: false }
}
