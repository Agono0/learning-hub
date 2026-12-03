/**
 * Turning stored rows into the reader's own view of them (18/30 PRG-001, PRG-007).
 *
 * The reading surfaces do not invent their numbers: a library row's progress comes from the stored
 * percent and status, and a highlight's place on the annotation strip comes from where its text
 * sits in the chapter it was quoted from. Both mappings live here rather than inside a component so
 * that the rules can be tested without a browser, and so that two surfaces (the progress panel and
 * the reader's strip) cannot drift into two different answers for the same stored row.
 */

import type { LibraryRow } from './library-progress'
import type { Mark } from './minimap'

/** The stored source columns these mappings read, as `/api/reading` returns them. */
export interface StoredSource {
  id: number
  title: string
  /** Integer percent, 0 to 100, as stored. */
  position: number
  status: string
  lastReadAt?: string | null
}

/**
 * A source as the progress view reads it. Pages are not known for a stored source, so the view
 * reports percent; a source that has pages is the reader's business, not this row's.
 */
export function libraryRowFromSource(source: StoredSource): LibraryRow {
  return {
    id: String(source.id),
    title: source.title,
    percent: source.position,
    status: source.status,
    lastOpenedAt: source.lastReadAt ?? null,
  }
}

/**
 * Where a quoted passage sits in the document, as a fraction from 0 to 1.
 *
 * The first chapter that contains the quote wins, and the position inside that chapter is the
 * offset of the quote over the chapter's length. A quote that no chapter contains returns null:
 * a mark drawn at the wrong place is worse than a mark that is not drawn, because the strip is a
 * map someone navigates by.
 */
export function markForQuote(quote: string, chapters: readonly string[]): Mark | null {
  const text = quote.trim()
  if (text === '' || chapters.length === 0) return null
  for (let index = 0; index < chapters.length; index += 1) {
    const chapter = chapters[index] ?? ''
    const at = chapter.indexOf(text)
    if (at < 0) continue
    const within = at / Math.max(1, chapter.length)
    return { at: Math.min(1, Math.max(0, (index + within) / chapters.length)), kind: 'highlight' }
  }
  return null
}

/** Every mark the document's highlights produce, in document order, skipping quotes it cannot place. */
export function marksForQuotes(quotes: readonly string[], chapters: readonly string[]): Mark[] {
  const marks: Mark[] = []
  for (const quote of quotes) {
    const mark = markForQuote(quote, chapters)
    if (mark) marks.push(mark)
  }
  return marks.sort((a, b) => a.at - b.at)
}
