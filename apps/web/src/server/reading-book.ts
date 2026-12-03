/**
 * Persist an imported EPUB as the book the reader opens (18/25 EPB-002).
 *
 * The importer already extracted the chapters in spine order; this is the step that keeps them, so the reader can be
 * reopened after a reload instead of re-parsing the file, and so the book has a direction before anyone visits a
 * settings panel. A re-import replaces the spine and leaves the reader's direction override and position alone: the
 * file changed, the reader's place in it did not.
 */
import { buildBook, detectBookDirection } from '@learning-hub/core'
import { storeBook, type SourceRow } from '@learning-hub/db'

export interface ExtractedBook {
  title: string
  author: string | null
  chapters: readonly { id: string; title: string; content: string }[]
}

/** The book row and its spine, written for a source that was just imported as an EPUB. */
export function persistImportedBook(
  source: SourceRow,
  extracted: ExtractedBook,
): { chapters: number; direction: 'rtl' | 'ltr'; skipped: number } {
  const book = buildBook({
    title: source.title || extracted.title,
    author: extracted.author,
    chapters: extracted.chapters,
  })
  const direction = detectBookDirection(book)
  storeBook({
    sourceId: source.id,
    detectedDirection: direction,
    chapters: book.chapters.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      markdown: chapter.markdown,
    })),
  })
  return { chapters: book.chapters.length, direction, skipped: book.skipped }
}
