/**
 * Reading state: where the reader stopped, the bookmarks they made, and the text layer of a PDF
 * (migrations 388, 389 and 390; spec 18/02 PDF-001, PDF-002, PDF-004 and file 04 RDG-002).
 *
 * The arithmetic lives in the pure core `pdf/` modules; this stores the result. A position is one row per
 * reader per document, so saving is an upsert and a reload always finds the last place. Page text is one
 * row per page, so a re-extraction replaces the page instead of growing a history.
 */
import { and, asc, desc, eq, isNull } from 'drizzle-orm'
import { clampPosition, type ReadingPosition } from '@learning-hub/core/pdf/document'
import { sortBookmarks, type Bookmark, type OutlineNode } from '@learning-hub/core/pdf/outline'
import {
  pageText,
  textConfidence,
  textLayerState,
  type PdfWord,
  type TextLayerState,
} from '@learning-hub/core/pdf/text'
import { getDb, type LearningHubDB } from '../client'
import { pdfOutline, pdfPages, readingBookmarks, readingPositions } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date }

export interface StoredPosition extends ReadingPosition {
  documentId: number
  pageCount: number | null
  mode: string
  updatedAt: string
}

export type RecentDocument = StoredPosition

export interface SaveBookmarkInput {
  key: string
  documentId: number
  page: number
  fraction?: number
  label?: string | null
  authorId: string
}

export interface PageRecord {
  page: number
  text: string
  words: PdfWord[] | null
  state: TextLayerState
  confidence: number
}

export function getPosition(
  documentId: number,
  actorId: string,
  opts: Opts = {},
): StoredPosition | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(readingPositions)
    .where(and(eq(readingPositions.documentId, documentId), eq(readingPositions.actorId, actorId)))
    .get()
  if (!row) return null
  return {
    documentId: row.documentId,
    page: row.page,
    fraction: row.fraction,
    pageCount: row.pageCount,
    mode: row.mode,
    updatedAt: row.updatedAt,
  }
}

/** Store where the reader is. The page is clamped into the document, so a shrunk file cannot point past its end. */
export function savePosition(
  input: {
    documentId: number
    actorId: string
    page: number
    fraction?: number
    pageCount?: number | null
    mode?: string
  },
  opts: Opts = {},
): StoredPosition {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const pageCount = input.pageCount ?? null
  const p = clampPosition(
    { page: input.page, fraction: input.fraction ?? 0 },
    pageCount ?? Math.max(1, input.page),
  )
  db.insert(readingPositions)
    .values({
      documentId: input.documentId,
      actorId: input.actorId,
      page: p.page,
      fraction: p.fraction,
      pageCount,
      mode: input.mode ?? 'scroll',
      updatedAt: at,
    })
    .onConflictDoUpdate({
      target: [readingPositions.documentId, readingPositions.actorId],
      set: {
        page: p.page,
        fraction: p.fraction,
        pageCount,
        mode: input.mode ?? 'scroll',
        updatedAt: at,
      },
    })
    .run()
  return {
    documentId: input.documentId,
    page: p.page,
    fraction: p.fraction,
    pageCount,
    mode: input.mode ?? 'scroll',
    updatedAt: at,
  }
}

/** The shelf order: what this reader opened most recently. */
export function recentDocuments(actorId: string, limit = 20, opts: Opts = {}): RecentDocument[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(readingPositions)
    .where(eq(readingPositions.actorId, actorId))
    .orderBy(desc(readingPositions.updatedAt))
    .limit(Math.max(1, Math.min(200, limit)))
    .all()
    .map((row) => ({
      documentId: row.documentId,
      page: row.page,
      fraction: row.fraction,
      pageCount: row.pageCount,
      mode: row.mode,
      updatedAt: row.updatedAt,
    }))
}

/**
 * The marks one reader made in one document.
 *
 * `author_id` is written on save and was read by nothing, so this returned every reader's marks for
 * the document and `removeBookmark` would remove any of them by key. The actor is a parameter here
 * for the same reason `getPosition` takes one.
 */
export function listBookmarks(documentId: number, actorId: string, opts: Opts = {}): Bookmark[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(readingBookmarks)
    .where(
      and(
        eq(readingBookmarks.documentId, documentId),
        eq(readingBookmarks.authorId, actorId),
        isNull(readingBookmarks.deletedAt),
      ),
    )
    .all()
  return sortBookmarks(
    rows.map((r) => ({
      id: r.id,
      page: r.page,
      fraction: r.fraction,
      label: r.label,
      createdAt: r.createdAt,
    })),
  )
}

/**
 * Add a bookmark. The same key twice changes nothing, so a retried save never doubles a mark.
 *
 * `bookmark_key` is globally unique (`reading_bookmarks_key_uq`), so a key already held by another
 * reader is a conflict rather than a retry: answering with that row would hand this reader someone
 * else's mark, page and label included.
 */
export function addBookmark(
  input: SaveBookmarkInput,
  opts: Opts = {},
): { bookmark: Bookmark | null; created: boolean; conflict: boolean } {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const label = input.label?.trim() ? input.label.trim().slice(0, 200) : null
  const page = Math.max(1, Math.trunc(input.page))
  const fraction = Math.min(1, Math.max(0, input.fraction ?? 0))
  const same = db
    .select()
    .from(readingBookmarks)
    .where(eq(readingBookmarks.bookmarkKey, input.key))
    .get()
  if (same) {
    if (same.authorId !== input.authorId) return { bookmark: null, created: false, conflict: true }
    return {
      bookmark: {
        id: same.id,
        page: same.page,
        fraction: same.fraction,
        label: same.label,
        createdAt: same.createdAt,
      },
      created: false,
      conflict: false,
    }
  }
  db.insert(readingBookmarks)
    .values({
      bookmarkKey: input.key,
      documentId: input.documentId,
      page,
      fraction,
      label,
      authorId: input.authorId,
      createdAt: at,
    })
    .run()
  const row = db
    .select()
    .from(readingBookmarks)
    .where(eq(readingBookmarks.bookmarkKey, input.key))
    .get()!
  return {
    bookmark: {
      id: row.id,
      page: row.page,
      fraction: row.fraction,
      label: row.label,
      createdAt: row.createdAt,
    },
    created: true,
    conflict: false,
  }
}

/** Remove one of this reader's bookmarks once; a second call reports it was already gone. */
export function removeBookmark(key: string, actorId: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const row = db
    .select()
    .from(readingBookmarks)
    .where(
      and(
        eq(readingBookmarks.bookmarkKey, key),
        eq(readingBookmarks.authorId, actorId),
        isNull(readingBookmarks.deletedAt),
      ),
    )
    .get()
  if (!row) return false
  db.update(readingBookmarks).set({ deletedAt: at }).where(eq(readingBookmarks.id, row.id)).run()
  return true
}

/**
 * Store the extracted text of pages. Re-extracting a page replaces it; a page whose layer is missing or
 * garbage keeps the state the extractor saw, so the reader can offer OCR instead of an empty selection.
 */
export function savePages(
  documentId: number,
  pages: readonly { page: number; words: readonly PdfWord[] | null; text?: string }[],
  opts: Opts = {},
): number {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  for (const p of pages) {
    const words = p.words ? [...p.words] : null
    const text = p.text ?? (words ? pageText(words) : '')
    const state = words ? textLayerState(words) : text.trim() === '' ? 'image-only' : 'text'
    const confidence = words ? textConfidence(text) : text.trim() === '' ? 0 : 1
    db.insert(pdfPages)
      .values({
        documentId,
        page: p.page,
        text,
        boxesJson: words ? JSON.stringify(words) : null,
        hasText: state === 'image-only' ? 0 : 1,
        confidence,
        state,
        updatedAt: at,
      })
      .onConflictDoUpdate({
        target: [pdfPages.documentId, pdfPages.page],
        set: {
          text,
          boxesJson: words ? JSON.stringify(words) : null,
          hasText: state === 'image-only' ? 0 : 1,
          confidence,
          state,
          updatedAt: at,
        },
      })
      .run()
  }
  return pages.length
}

function toPageRecord(row: typeof pdfPages.$inferSelect): PageRecord {
  let words: PdfWord[] | null = null
  if (row.boxesJson) {
    try {
      words = JSON.parse(row.boxesJson) as PdfWord[]
    } catch {
      words = null
    }
  }
  return {
    page: row.page,
    text: row.text,
    words,
    state: row.state as TextLayerState,
    confidence: row.confidence,
  }
}

export function getPage(documentId: number, page: number, opts: Opts = {}): PageRecord | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(pdfPages)
    .where(and(eq(pdfPages.documentId, documentId), eq(pdfPages.page, page)))
    .get()
  return row ? toPageRecord(row) : null
}

/** Every stored page in page order, which is what search runs over. */
export function listPages(documentId: number, opts: Opts = {}): PageRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(pdfPages)
    .where(eq(pdfPages.documentId, documentId))
    .orderBy(asc(pdfPages.page))
    .all()
    .map(toPageRecord)
}

export interface StoredOutline {
  documentId: number
  nodes: OutlineNode[]
  pageCount: number | null
  extractedAt: string
}

function toStoredOutline(row: typeof pdfOutline.$inferSelect): StoredOutline {
  let nodes: OutlineNode[] = []
  try {
    const parsed = JSON.parse(row.nodesJson) as unknown
    if (Array.isArray(parsed)) nodes = parsed as OutlineNode[]
  } catch {
    nodes = []
  }
  return {
    documentId: row.documentId,
    nodes,
    pageCount: row.pageCount,
    extractedAt: row.extractedAt,
  }
}

/** Copy the file's own outline in. Re-ingesting the same document replaces the tree rather than stacking. */
export function saveOutline(
  input: { documentId: number; nodes: readonly OutlineNode[]; pageCount?: number | null },
  opts: Opts = {},
): StoredOutline {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const nodesJson = JSON.stringify(input.nodes)
  const pageCount = input.pageCount ?? null
  db.insert(pdfOutline)
    .values({ documentId: input.documentId, nodesJson, pageCount, extractedAt: at })
    .onConflictDoUpdate({
      target: [pdfOutline.documentId],
      set: { nodesJson, pageCount, extractedAt: at },
    })
    .run()
  return { documentId: input.documentId, nodes: [...input.nodes], pageCount, extractedAt: at }
}

/** The stored outline, or null when the file carried none (a scan, or a PDF without a tree). */
export function getOutline(documentId: number, opts: Opts = {}): StoredOutline | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(pdfOutline).where(eq(pdfOutline.documentId, documentId)).get()
  return row ? toStoredOutline(row) : null
}
