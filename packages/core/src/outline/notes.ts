/**
 * OTL-005: notes and highlights counted against outline entries, so the contents
 * pane can show where the reader has written something and jump there.
 */
import type { OutlineEntry } from './types'

/** An annotation, as much of one as the outline needs. */
export interface AnnotationRef {
  id: string
  page?: number
  word?: number
}

/** A section with a very large number of notes stops counting at this many. */
export const OUTLINE_NOTE_LIMIT = 500

export interface EntryNotes {
  id: string
  title: string
  count: number
  /** The first note in reading order, the one a jump lands on. */
  firstId?: string
  /** True when the section has more notes than the limit and `count` is a floor. */
  capped?: boolean
}

function flatten(entries: OutlineEntry[]): OutlineEntry[] {
  const out: OutlineEntry[] = []
  const walk = (list: OutlineEntry[]) => {
    for (const entry of list) {
      out.push(entry)
      walk(entry.children)
    }
  }
  walk(entries)
  return out
}

/**
 * Count annotations per entry by reading order: a note belongs to the section it
 * falls in, and the section runs from its own offset to the next entry's.
 */
export function noteCounts(entries: OutlineEntry[], annotations: AnnotationRef[]): EntryNotes[] {
  const flat = flatten(entries)
  const sorted = [...annotations].sort(
    (a, b) => (a.word ?? 0) - (b.word ?? 0) || (a.id < b.id ? -1 : 1),
  )
  return flat.map((entry, index) => {
    const from = entry.wordStart ?? 0
    const to = flat[index + 1]?.wordStart ?? Number.POSITIVE_INFINITY
    const inRange = sorted.filter((a) => {
      const at = a.word ?? 0
      return at >= from && at < to
    })
    const notes: EntryNotes = {
      id: entry.id,
      title: entry.title,
      count: Math.min(inRange.length, OUTLINE_NOTE_LIMIT),
    }
    if (inRange.length > 0) notes.firstId = inRange[0]!.id
    if (inRange.length > OUTLINE_NOTE_LIMIT) notes.capped = true
    return notes
  })
}

/** OTL-005 rule 2: show only the sections that have notes. */
export function sectionsWithNotes(counts: EntryNotes[]): EntryNotes[] {
  return counts.filter((c) => c.count > 0)
}

/** OTL-005 rule 3: the note a jump lands on, or null when the section is empty. */
export function firstNoteIn(counts: EntryNotes[], entryId: string): string | null {
  return counts.find((c) => c.id === entryId)?.firstId ?? null
}

/** OTL-005 rule 4: the count also has a text form for a screen reader. */
export function countLabel(count: number): {
  key: 'outline.notes.count'
  params: { count: number }
} {
  return { key: 'outline.notes.count', params: { count } }
}
