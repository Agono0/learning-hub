/**
 * Persist an imported EPUB as the book the reader opens (18/25 EPB-002).
 *
 * The importer already extracted the chapters in spine order; this is the step that keeps them, so the reader can be
 * reopened after a reload instead of re-parsing the file, and so the book has a direction before anyone visits a
 * settings panel. A re-import replaces the spine and leaves the reader's direction override and position alone: the
 * file changed, the reader's place in it did not.
 */
import type { type BookSection } from '@learning-hub/core/reading/book-structure'
import { buildBook } from '@learning-hub/core/reading/reader-book'
import { detectBookDirection } from '@learning-hub/core/reading/reader-direction'
import type { type SourceRow } from '@learning-hub/db/repos/reading'
import { storeBook, storeBookPages } from '@learning-hub/db/repos/reading-book'
import { ApiError } from '@/lib/api'

export interface ExtractedBook {
  title: string
  author: string | null
  chapters: readonly {
    id: string
    title: string
    content: string
    /** The headings inside the chapter, as the extractor read them; omitted means they are read from `content`. */
    sections?: readonly BookSection[]
    /** The depth the book's own navigation nests the chapter at; omitted means the opening heading decides. */
    depth?: 0 | 1 | 2
  }[]
}

/** The book row and its spine, written for a source that was just imported as an EPUB. */
export function persistImportedBook(
  source: SourceRow,
  extracted: ExtractedBook,
): { chapters: number; sections: number; direction: 'rtl' | 'ltr'; skipped: number } {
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
      sections: chapter.sections,
      depth: chapter.depth,
    })),
  })
  return {
    chapters: book.chapters.length,
    sections: book.chapters.reduce((count, chapter) => count + chapter.sections.length, 0),
    direction,
    skipped: book.skipped,
  }
}

/**
 * Refuse a page plan that hit its bound (18/25 EPB-004).
 *
 * A fixed book whose pages fit is imported; a book over the bound is refused with the reason it was read and refused,
 * not as an unreadable file. The refusal carries a catalog key, because a person reads it: the words live in en and ar
 * with the rest, and the English line is only the fallback for a caller with no catalog.
 */
export function refuseOversizedPagePlan(extracted: {
  layout: 'reflow' | 'fixed'
  pages:
    | { ok: true; images: readonly { href: string; byteLength: number }[] }
    | { ok: false; reasonKey: string; href: string | null }
}): void {
  if (extracted.layout !== 'fixed' || extracted.pages.ok) return
  const code = extracted.pages.reasonKey
  throw new ApiError(
    400,
    `This is a fixed-layout book and ${code}.`,
    { code, href: extracted.pages.href },
    code,
  )
}

/**
 * Persist a fixed-layout book: its pages, then its book row (18/25 EPB-004).
 *
 * The pages come from the extractor already bounded and already carrying their own bytes, so this is a write and not a
 * decision. The direction is read from the pages' text layers when they have any - an Arabic textbook says so in its
 * own words - and a book with no text at all starts right to left, which is this app's own direction until the reader
 * chooses otherwise in the settings sheet.
 */
export function persistImportedFixedBook(
  source: SourceRow,
  extracted: {
    title: string
    author: string | null
    /** The spine's declared page order; decides the direction of a book with no text to detect it from. */
    progression?: 'rtl' | 'ltr' | null
    pages: {
      ok: true
      images: readonly {
        href: string
        mediaType: string
        bytes: Uint8Array
        textLayer: string | null
      }[]
    }
  },
): { pages: number; bytes: number; direction: 'rtl' | 'ltr' } {
  const written = storeBookPages({
    sourceId: source.id,
    pages: extracted.pages.images.map((page) => ({
      href: page.href,
      mediaType: page.mediaType,
      bytes: page.bytes,
      textLayer: page.textLayer,
    })),
  })

  const layers = extracted.pages.images
    .map((page, index) => ({
      id: `p${index + 1}`,
      title: `Page ${index + 1}`,
      content: page.textLayer ?? '',
    }))
    .filter((chapter) => chapter.content.length > 0)
  const direction = layers.length
    ? detectBookDirection(
        buildBook({
          title: source.title || extracted.title,
          author: extracted.author,
          chapters: layers,
        }),
      )
    : (extracted.progression ?? 'rtl')

  storeBook({ sourceId: source.id, detectedDirection: direction, chapters: [] })
  return { pages: written.pages, bytes: written.bytes, direction }
}
