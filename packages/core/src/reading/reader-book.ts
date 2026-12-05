/**
 * The book a reader opens (spec 18/25 EPB-002).
 *
 * An imported EPUB arrives as a list of chapters in the order the book's own spine gives them. This module turns that
 * list into the book the reader draws: the spine in reading order, a table of contents that keeps each chapter's own
 * title, and the counts the reader shows. Nothing here guesses an order from file names: the caller passes the
 * chapters in spine order and this module keeps it.
 *
 * A chapter with no text is not a page. It is dropped and counted, because a blank page in the middle of a book reads
 * as a loading failure to the person turning to it, and the count is what lets the reader say how many were skipped
 * instead of silently shortening the book.
 *
 * The tree does not stop at the chapter. Each chapter keeps the sections its own headings state (`./book-structure`),
 * and the contents list is the book's structure rather than one row per spine file: a chapter row, then a row per
 * heading inside it, each carrying the character offset it starts at so a jump lands on the heading and not just at
 * the top of the chapter.
 */
import { sectionAtOffset, sectionsOf, type BookSection } from './book-structure'

export interface ChapterInput {
  /** The spine item id from the package document. Stable across re-imports of the same file. */
  id: string
  title: string
  /** Chapter body as Markdown, already sanitised by the importer. */
  content: string
  /**
   * The chapter's sections as the importer read them. Omitted (or empty) means they are read out of `content`, which
   * is what keeps a book stored before this shape existed, and a Markdown file, on the same structure as an EPUB.
   */
  sections?: readonly BookSection[]
  /**
   * The depth the book's own navigation nests this chapter at. Omitted when the import had no navigation document:
   * the depth then comes from the chapter's opening heading, as it always has.
   */
  depth?: 0 | 1 | 2
}

export interface BookChapter {
  /** Position in the spine, from 0. The reader's position and progress are stated in this number. */
  ordinal: number
  id: string
  title: string
  markdown: string
  words: number
  /** Where the chapter sits in the contents: 0 top level, 1-2 nested under the parts the book's navigation states. */
  depth: 0 | 1 | 2
  /** The headings inside this chapter, in document order. Empty for a chapter with no headings. */
  sections: BookSection[]
}

export interface TocEntry {
  ordinal: number
  title: string
  /** 0 for a chapter, 1 and 2 for the sub-headings the chapter opens with. */
  depth: 0 | 1 | 2
  /** Where the entry starts inside its chapter: 0 for the chapter itself, the heading's offset for a section. */
  offset: number
  /** The chapter id for a chapter row, the section id for a section row. Stable across a re-import of the same file. */
  sectionId: string
}

export interface Book {
  title: string
  author: string | null
  chapters: BookChapter[]
  toc: TocEntry[]
  words: number
  /** Chapters that carried no text and are not part of the book. */
  skipped: number
}

const HEADING = /^(#{1,3})\s+(.+)$/m

function wordsIn(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

/** A chapter's title when the spine gave none, so the contents list never shows a blank row. */
function titleFor(chapter: ChapterInput, ordinal: number): string {
  const given = chapter.title.trim()
  if (given) return given
  const heading = HEADING.exec(chapter.content.trim())
  if (heading?.[2]) return heading[2].trim()
  return `Section ${ordinal + 1}`
}

/**
 * The depth a chapter sits at in the contents. A chapter that opens with `##` is a sub-section of the book rather
 * than a top-level chapter, and the contents list says so; a chapter that opens with a plain paragraph is top level.
 */
function depthOf(markdown: string): 0 | 1 | 2 {
  const heading = HEADING.exec(markdown.trim())
  if (!heading) return 0
  const level = heading[1]?.length ?? 1
  if (level <= 1) return 0
  return level === 2 ? 1 : 2
}

export interface BuildBookInput {
  title: string
  author?: string | null
  chapters: readonly ChapterInput[]
}

/**
 * The book in spine order. Titles fall back to the chapter's own first heading, then to its position, so no chapter is
 * unnameable; empty chapters are dropped and counted.
 */
export function buildBook(input: BuildBookInput): Book {
  const chapters: BookChapter[] = []
  let skipped = 0
  let words = 0
  for (const chapter of input.chapters) {
    const markdown = chapter.content.trim()
    if (!markdown) {
      skipped += 1
      continue
    }
    const ordinal = chapters.length
    const wordsHere = wordsIn(markdown)
    words += wordsHere
    const given = chapter.sections ?? []
    chapters.push({
      ordinal,
      id: chapter.id,
      title: titleFor(chapter, ordinal),
      markdown,
      words: wordsHere,
      // The navigation's nesting when the import read one; the opening heading's level when it did not.
      depth: chapter.depth ?? depthOf(markdown),
      // Read out of the body when the importer did not say, so a chapter from a Markdown file and one from an EPUB
      // spine item answer the same question the same way.
      sections: given.length > 0 ? [...given] : sectionsOf(markdown),
    })
  }

  const title = input.title.trim() || chapters[0]?.title || 'Untitled book'
  const author = input.author?.trim() ? input.author.trim() : null
  return {
    title,
    author,
    chapters,
    toc: contentsOf(chapters),
    words,
    skipped,
  }
}

/**
 * The contents list: one row per chapter, then one row per section under it.
 *
 * A chapter whose own opening heading is the chapter's title is not listed twice: that heading is the chapter row, and
 * repeating its words one line down would say the book has two of them. Every other heading inside the chapter is a
 * row at depth 1 or 2, so the list shows the tree the document states.
 */
function contentsOf(chapters: readonly BookChapter[]): TocEntry[] {
  const toc: TocEntry[] = []
  for (const chapter of chapters) {
    toc.push({
      ordinal: chapter.ordinal,
      title: chapter.title,
      depth: chapter.depth,
      offset: 0,
      sectionId: chapter.id,
    })
    for (const section of chapter.sections) {
      if (section.offset === 0 && section.title === chapter.title) continue
      toc.push({
        ordinal: chapter.ordinal,
        title: section.title,
        // One step in from the chapter for a `##` heading, two for a `###` or deeper one: the tree the document states,
        // drawn in the two indents a sheet has room for.
        depth: section.level === 3 ? 2 : 1,
        offset: section.offset,
        sectionId: section.id,
      })
    }
  }
  return toc
}

/** The section a character offset inside one chapter falls in, for naming the place the reader is at. */
export function sectionAt(book: Book, ordinal: number, offset: number): BookSection | null {
  const chapter = book.chapters[ordinal]
  if (!chapter) return null
  return sectionAtOffset(chapter.sections, offset)
}

/** The chapter the reader is on, or the first one when the stored ordinal no longer exists after a re-import. */
export function chapterAt(book: Book, ordinal: number): BookChapter | null {
  if (book.chapters.length === 0) return null
  return book.chapters[ordinal] ?? book.chapters[0] ?? null
}

/** The next chapter in spine order, or null at the end of the book. Never wraps: the end is the end. */
export function chapterAfter(book: Book, ordinal: number): BookChapter | null {
  return book.chapters[ordinal + 1] ?? null
}

/** The previous chapter in spine order, or null at the start of the book. */
export function chapterBefore(book: Book, ordinal: number): BookChapter | null {
  return ordinal > 0 ? (book.chapters[ordinal - 1] ?? null) : null
}

/** How the book describes itself under its title: the author when there is one, and the size of the book. */
export function bookSubtitle(book: Book): string {
  const parts: string[] = []
  if (book.author) parts.push(book.author)
  parts.push(book.chapters.length === 1 ? '1 chapter' : `${book.chapters.length} chapters`)
  return parts.join(' · ')
}
