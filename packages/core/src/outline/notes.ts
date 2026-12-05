/**
 * Outline and notes together (spec 18/48 OTL-005).
 *
 * Each outline row can carry how many notes and highlights sit in its section, with the number written out
 * beside the badge so the count is never a bare dot. A reader can filter the outline down to the sections that
 * have notes and jump to the first one. Badges are only built up to a limit: past it the pane shows the count
 * for the sections on screen and leaves the rest, because counting every note of a large document on every
 * keystroke is what makes a pane feel broken.
 */
import type { OutlineEntry } from './build'

export const BADGE_LIMIT = 500

export interface SectionNote {
  id: string
  sectionId: string
  page: number | null
}

export interface CountedRow {
  id: string
  count: number
  /** The count written out, for a reader who cannot see the badge. Null when the section has none. */
  label: { key: 'l6.outline.notes'; count: number } | null
}

export function noteCounts(
  entries: readonly OutlineEntry[],
  notes: readonly SectionNote[],
): CountedRow[] {
  const counts = new Map<string, number>()
  for (const note of notes.slice(0, BADGE_LIMIT)) {
    counts.set(note.sectionId, (counts.get(note.sectionId) ?? 0) + 1)
  }
  return entries.map((entry) => {
    const count = counts.get(entry.id) ?? 0
    return {
      id: entry.id,
      count,
      label: count === 0 ? null : { key: 'l6.outline.notes', count },
    }
  })
}

/** The sections that have notes, in outline order. */
export function sectionsWithNotes(
  entries: readonly OutlineEntry[],
  notes: readonly SectionNote[],
): OutlineEntry[] {
  const withNotes = new Set(notes.map((n) => n.sectionId))
  return entries.filter((entry) => withNotes.has(entry.id))
}

/** The first note of a section, which is where the jump lands. */
export function firstNote(notes: readonly SectionNote[], sectionId: string): SectionNote | null {
  return notes.find((note) => note.sectionId === sectionId) ?? null
}

/** True while the badge pass is within its limit, so the pane can say it is partial rather than lie. */
export function badgesComplete(notes: readonly SectionNote[]): boolean {
  return notes.length <= BADGE_LIMIT
}
