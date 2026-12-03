/** ZNE-005: a region links to a note, and deleting the note does not leave a dead link. */
import type { Region } from './types'

export function linkNote(regions: Region[], regionId: string, noteId: string): Region[] {
  return regions.map((r) =>
    r.id === regionId && !r.noteIds.includes(noteId)
      ? { ...r, noteIds: [...r.noteIds, noteId] }
      : r,
  )
}

export function unlinkNote(regions: Region[], regionId: string, noteId: string): Region[] {
  return regions.map((r) =>
    r.id === regionId ? { ...r, noteIds: r.noteIds.filter((n) => n !== noteId) } : r,
  )
}

/** Called when a note is deleted: every region drops it, so no region points at nothing. */
export function dropNote(regions: Region[], noteId: string): Region[] {
  return regions.map((r) =>
    r.noteIds.includes(noteId) ? { ...r, noteIds: r.noteIds.filter((n) => n !== noteId) } : r,
  )
}

export function regionsForNote(regions: Region[], noteId: string): Region[] {
  return regions.filter((r) => r.noteIds.includes(noteId))
}
