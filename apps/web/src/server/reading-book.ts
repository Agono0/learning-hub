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
import { ApiError } from '@/lib/api'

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

/**
 * A fixed-layout book is pages, not chapters, and this build has nowhere to put the pages yet.
 *
 * The extractor reads them - layout from the OPF, every page image under the bound - so the refusal here is about
 * storage, not about the book: it says what was found, so the person importing it is not told the file is unreadable
 * when it is not. When page storage and the asset route land, this becomes the write instead of the refusal.
 */
export function refuseFixedLayoutBook(extracted: {
  layout: 'reflow' | 'fixed'
  pages:
    | { ok: true; images: readonly { href: string; byteLength: number }[] }
    | { ok: false; reasonKey: string; href: string | null }
}): void {
  if (extracted.layout !== 'fixed') return
  if (!extracted.pages.ok) {
    const why =
      extracted.pages.reasonKey === 'l6.epub.pagesOverLimit'
        ? 'it has more pages than the 400-page bound'
        : extracted.pages.reasonKey === 'l6.epub.imageTooBig'
          ? `page ${extracted.pages.href ?? ''} is over the 8 MB per-image bound`
          : 'its pages are over the 200 MB total bound'
    throw new ApiError(400, `This is a fixed-layout book and ${why}.`)
  }
  const count = extracted.pages.images.length
  throw new ApiError(
    400,
    `This is a fixed-layout book: ${count} page${count === 1 ? '' : 's'} read, and this build cannot store pages yet.`,
  )
}
