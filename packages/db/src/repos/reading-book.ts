/**
 * The reader's book: the spine of an imported EPUB, where the reader left off, and the reader's own settings
 * (18/25 EPB-002, 18/30 RDM-005/006, 18/37 VRT-001).
 *
 * Chapters are stored one row each, in spine order, so opening a chapter does not load the whole book and a re-import
 * replaces chapters without rewriting one enormous row. The position is a spine ordinal plus a character offset, never
 * a scroll pixel: pixels depend on the window, the font and the line height, so a pixel saved on a phone lands in the
 * middle of a sentence on a desktop. `updated_at` on both the position and the settings is what the sync merge
 * compares, which is how the later write wins across devices.
 */
import { and, asc, eq } from 'drizzle-orm'
import {
  DEFAULT_READER_SETTINGS,
  parseReaderSettings,
  serializeReaderSettings,
  type ReaderSettings,
} from '@learning-hub/core/reading/reader-settings'
import { type BookSection } from '@learning-hub/core/reading/book-structure'
import { getDb, type LearningHubDB } from '../client'
import {
  INSTALL_READING_PREFS_WORKSPACE,
  readingBookChapters,
  readingBookPages,
  readingBooks,
  readingOffsets,
  readingPrefs,
} from '../schema'
import { withTransaction } from '../transaction'
import { installScopeMatches } from './install-scope'

export type ReadingBookRow = typeof readingBooks.$inferSelect
export type ReadingChapterRow = typeof readingBookChapters.$inferSelect
export type ReadingOffsetRow = typeof readingOffsets.$inferSelect

export interface ChapterToStore {
  /** The spine item id from the package document. */
  id: string
  title: string
  markdown: string
  /**
   * The headings inside this chapter, as the importer read them. Omitted for a chapter with no headings, and for a
   * caller that would rather the reader read them out of the Markdown; both leave the column NULL.
   */
  sections?: readonly BookSection[]
  /**
   * The depth the book's own navigation document nests this chapter at. Omitted (stored NULL) when the import had no
   * navigation document; a reopened book then reads the depth from the chapter's opening heading, as it always has.
   */
  depth?: 0 | 1 | 2
}

export interface StoredBook {
  book: ReadingBookRow
  chapters: ReadingChapterRow[]
}

export interface StoreBookInput {
  sourceId: number
  chapters: readonly ChapterToStore[]
  /** The direction the book's own text asks for, stored as the initial value only when the reader has not chosen. */
  detectedDirection: 'rtl' | 'ltr'
  now?: Date
}

/**
 * Write a book's spine, replacing whatever this source held before. A re-import of the same file produces the same
 * chapters in the same order, so the reader's stored position keeps pointing at the page it pointed at; a re-import of
 * a different file is a different book and the position is left to the reader to move.
 */
export function storeBook(input: StoreBookInput, opts: { db?: LearningHubDB } = {}): StoredBook {
  const db = opts.db ?? getDb()
  const at = (input.now ?? new Date()).toISOString()

  const existing = db
    .select()
    .from(readingBooks)
    .where(eq(readingBooks.sourceId, input.sourceId))
    .all()[0]

  if (existing) {
    db.update(readingBooks)
      .set({ updatedAt: at })
      .where(eq(readingBooks.sourceId, input.sourceId))
      .run()
  } else {
    db.insert(readingBooks)
      .values({
        sourceId: input.sourceId,
        direction: null,
        importedAt: at,
        updatedAt: at,
      })
      .run()
  }

  db.delete(readingBookChapters).where(eq(readingBookChapters.sourceId, input.sourceId)).run()
  if (input.chapters.length > 0) {
    db.insert(readingBookChapters)
      .values(
        input.chapters.map((chapter, ordinal) => ({
          sourceId: input.sourceId,
          ordinal,
          spineId: chapter.id,
          title: chapter.title,
          markdown: chapter.markdown,
          sections:
            chapter.sections && chapter.sections.length > 0
              ? JSON.stringify(chapter.sections)
              : null,
          depth: chapter.depth ?? null,
        })),
      )
      .run()
  }

  const stored = getBook(input.sourceId, { db })
  if (!stored) throw new Error('reading book row missing right after it was written')
  return stored
}

/**
 * The sections stored with one chapter, or null when the row has none (written before the column existed, or a chapter
 * with no headings). A row that will not parse is null for the same reason: the reader then reads the structure out of
 * the chapter's Markdown instead of drawing a contents list it cannot trust.
 */
export function readChapterSections(row: ReadingChapterRow): BookSection[] | null {
  if (!row.sections) return null
  try {
    const parsed: unknown = JSON.parse(row.sections)
    if (!Array.isArray(parsed)) return null
    const sections: BookSection[] = []
    for (const item of parsed) {
      if (typeof item !== 'object' || item === null) continue
      const value = item as Partial<BookSection>
      if (typeof value.id !== 'string' || typeof value.title !== 'string') continue
      if (typeof value.offset !== 'number' || !Number.isFinite(value.offset)) continue
      const level = value.level === 1 || value.level === 2 || value.level === 3 ? value.level : 2
      sections.push({ id: value.id, title: value.title, level, offset: value.offset })
    }
    return sections
  } catch {
    return null
  }
}

/**
 * The depth stored with one chapter, or null when the row has none (written before the column existed, or a book with
 * no navigation document). Anything outside 0-2 is null for the same reason a broken sections list is: the reader
 * then falls back on the chapter's own opening heading rather than drawing a contents list it cannot trust.
 */
export function readChapterDepth(row: ReadingChapterRow): 0 | 1 | 2 | null {
  return row.depth === 0 || row.depth === 1 || row.depth === 2 ? row.depth : null
}

/** The book and its spine in reading order, or null when this source was never imported as a book. */
export function getBook(sourceId: number, opts: { db?: LearningHubDB } = {}): StoredBook | null {
  const db = opts.db ?? getDb()
  const book = db.select().from(readingBooks).where(eq(readingBooks.sourceId, sourceId)).all()[0]
  if (!book) return null
  const chapters = db
    .select()
    .from(readingBookChapters)
    .where(eq(readingBookChapters.sourceId, sourceId))
    .orderBy(asc(readingBookChapters.ordinal))
    .all()
  return { book, chapters }
}

/** The reader's direction override for one book: null means follow the text. */
export function setBookDirection(
  sourceId: number,
  direction: 'rtl' | 'ltr' | null,
  opts: { db?: LearningHubDB; now?: Date } = {},
): ReadingBookRow | null {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const updated = db
    .update(readingBooks)
    .set({ direction, updatedAt: at })
    .where(eq(readingBooks.sourceId, sourceId))
    .returning()
    .all()[0]
  return updated ?? null
}

export interface SavePositionInput {
  sourceId: number
  ordinal: number
  charOffset: number
  percent: number
  device?: string | null
  now?: Date
}

/**
 * Where the reader left off. One row per source: the latest write wins, and its timestamp is what a sync compares.
 *
 * `ordinal` carries two meanings by book layout: the page number for a fixed-layout book, whose spine is its pages, and
 * the chapter's spine position for a reflowed one, where `charOffset` then says how far into that chapter. `percent` is
 * written by both lanes as the fraction of the book read, which is what lets a later migration tell the two apart
 * without guessing, and is why it is never left to the caller to invent.
 */
export function saveReadingPosition(
  input: SavePositionInput,
  opts: { db?: LearningHubDB } = {},
): ReadingOffsetRow {
  const db = opts.db ?? getDb()
  const at = (input.now ?? new Date()).toISOString()
  const values = {
    sourceId: input.sourceId,
    ordinal: Math.max(0, Math.trunc(input.ordinal) || 0),
    charOffset: Math.max(0, Math.trunc(input.charOffset) || 0),
    percent: Math.max(0, Math.min(100, input.percent)),
    device: input.device ?? null,
    updatedAt: at,
  }
  db.insert(readingOffsets)
    .values(values)
    .onConflictDoUpdate({
      target: readingOffsets.sourceId,
      set: {
        ordinal: values.ordinal,
        charOffset: values.charOffset,
        percent: values.percent,
        device: values.device,
        updatedAt: values.updatedAt,
      },
    })
    .run()
  // The row the table holds, not the six fields this lane wrote: `reading_positions` also carries the
  // document lane's columns (migration 388), and their defaults belong to the database, not to us.
  return (
    db.select().from(readingOffsets).where(eq(readingOffsets.sourceId, input.sourceId)).all()[0] ??
    values
  )
}

export function getReadingPosition(
  sourceId: number,
  opts: { db?: LearningHubDB } = {},
): ReadingOffsetRow | null {
  const db = opts.db ?? getDb()
  return (
    db.select().from(readingOffsets).where(eq(readingOffsets.sourceId, sourceId)).all()[0] ?? null
  )
}

/**
 * The key a workspace's settings row lives under (#7771).
 *
 * A route passes the workspace its principal resolved to; a caller with no workspace - the CLI, a
 * headless host, a single-device install - gets the install's own row. `null` is not "every
 * workspace" here: it is the one row that install holds.
 */
export const readingPrefsKey = (workspaceId: string | null | undefined): string =>
  workspaceId ?? INSTALL_READING_PREFS_WORKSPACE

/**
 * The reader's settings, tolerant of a row written by an older build: a bad field falls back on its own.
 *
 * The row is the caller's workspace's, so two seats on one install can read in different sizes.
 */
export function getReaderSettings(
  opts: { db?: LearningHubDB; workspaceId?: string | null } = {},
): ReaderSettings {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(readingPrefs)
    .where(installScopeMatches(readingPrefs.workspaceId, readingPrefsKey(opts.workspaceId)))
    .all()[0]
  if (!row) return { ...DEFAULT_READER_SETTINGS }
  return parseReaderSettings(row.settings)
}

export function saveReaderSettings(
  settings: ReaderSettings,
  opts: { db?: LearningHubDB; now?: Date; workspaceId?: string | null } = {},
): ReaderSettings {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const stored = parseReaderSettings(settings)
  const key = readingPrefsKey(opts.workspaceId)
  db.insert(readingPrefs)
    .values({ workspaceId: key, settings: serializeReaderSettings(stored), updatedAt: at })
    .onConflictDoUpdate({
      target: readingPrefs.workspaceId,
      set: { settings: serializeReaderSettings(stored), updatedAt: at },
    })
    .run()
  return stored
}

export interface PageToStore {
  /** The page's path inside the archive, kept so a re-import can match pages. */
  href: string
  mediaType: string
  bytes: Uint8Array
  textLayer?: string | null
}

/** A page without its bytes: what a list or a payload needs, and never more than that. */
export interface PageSummary {
  ordinal: number
  href: string
  mediaType: string
  byteLength: number
  textLayer: string | null
}

/**
 * Write a fixed-layout book's pages, replacing whatever this source held before.
 *
 * A re-import of the same file produces the same pages in the same order, so the reader's stored page keeps meaning
 * what it meant; the delete-then-insert is one transaction so a book is never half a book on the shelf.
 */
export function storeBookPages(
  input: { sourceId: number; pages: readonly PageToStore[] },
  opts: { db?: LearningHubDB } = {},
): { pages: number; bytes: number } {
  const db = opts.db ?? getDb()
  let total = 0
  withTransaction((tx) => {
    tx.delete(readingBookPages).where(eq(readingBookPages.sourceId, input.sourceId)).run()
    input.pages.forEach((page, ordinal) => {
      total += page.bytes.byteLength
      tx.insert(readingBookPages)
        .values({
          sourceId: input.sourceId,
          ordinal,
          href: page.href,
          mediaType: page.mediaType,
          byteLength: page.bytes.byteLength,
          dataBase64: Buffer.from(page.bytes).toString('base64'),
          textLayer: page.textLayer ?? null,
        })
        .run()
    })
  }, db)
  return { pages: input.pages.length, bytes: total }
}

/** The page list for a book: ordinals, media types and sizes, with no image bytes read. */
export function listBookPages(sourceId: number, opts: { db?: LearningHubDB } = {}): PageSummary[] {
  const db = opts.db ?? getDb()
  return db
    .select({
      ordinal: readingBookPages.ordinal,
      href: readingBookPages.href,
      mediaType: readingBookPages.mediaType,
      byteLength: readingBookPages.byteLength,
      textLayer: readingBookPages.textLayer,
    })
    .from(readingBookPages)
    .where(eq(readingBookPages.sourceId, sourceId))
    .orderBy(asc(readingBookPages.ordinal))
    .all()
}

/** One page, bytes included: what the page route serves. */
export function readBookPage(
  sourceId: number,
  ordinal: number,
  opts: { db?: LearningHubDB } = {},
): { mediaType: string; bytes: Uint8Array; href: string; textLayer: string | null } | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(readingBookPages)
    .where(and(eq(readingBookPages.sourceId, sourceId), eq(readingBookPages.ordinal, ordinal)))
    .all()[0]
  if (!row) return null
  return {
    mediaType: row.mediaType,
    bytes: new Uint8Array(Buffer.from(row.dataBase64, 'base64')),
    href: row.href,
    textLayer: row.textLayer,
  }
}
