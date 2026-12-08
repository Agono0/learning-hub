/** Split from schema.ts — // ─── Reading pipeline ─────────────────────────────────────────────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import type { SourceKind } from '@learning-hub/core/types'
import type { HighlightTriage } from '@learning-hub/core/types'
import type { ReadingReason } from '@learning-hub/core/reading/inbox'

// ─── Reading pipeline ───────────────────────────────────────────────────────

export const sources = table(
  'sources',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind').$type<SourceKind>().notNull(),
    title: text('title').notNull(),
    url: text('url'),
    content: text('content').notNull(), // extracted full text
    // The length of `content` in words, kept where the body is written so a list can show a
    // document's size without reading the body (migration 761, #5806). Written by
    // `createSource` and by `updateSource` whenever the text changes; 0 on an empty body.
    wordCount: integer('word_count').notNull().default(0),
    priority: real('priority').notNull().default(50), // SuperMemo-style 0-100
    position: integer('position').notNull().default(0), // reading position %
    // Exact word offset the next chunk starts at (migration 514); null on older rows.
    positionWord: integer('position_word'),
    status: text('status').notNull().default('queued'), // queued|reading|done
    addedAt: text('added_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    lastReadAt: text('last_read_at'),
    // The workspace the source belongs to (migration 716). 'local' is the install's own workspace,
    // the value the other workspace_id columns default to; no foreign key, as for those.
    // Nullable since 816/817: the install's own rows answer null (#8304). A fresh database is
    // built from this file, so the constraint and the default have to be absent here too.
    workspaceId: text('workspace_id'),
  },
  (t) => [index('sources_priority_idx').on(t.priority)],
)

/** Reading highlights extracted from sources, triaged into cards. */
export const highlights = table(
  'highlights',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sourceId: integer('source_id')
      .notNull()
      .references(() => sources.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    note: text('note'),
    triaged: integer('triaged').$type<HighlightTriage>().notNull().default(0),
    cardId: integer('card_id'),
    strength: real('strength').notNull().default(0.5), // Readwise-style resurfacing
    lastReviewedAt: text('last_reviewed_at'),
    // UTC day last shown in the daily list, and the UTC day a snooze ends (migration 513).
    lastShownOn: text('last_shown_on'),
    snoozedUntil: text('snoozed_until'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('highlights_source_idx').on(t.sourceId)],
)

/** Annotation change log, one line per highlight event (migration 511, spec 18.51 VRS-001). Device-local. */
export const annotationLog = table(
  'annotation_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    annotationId: integer('annotation_id').notNull(),
    sourceId: integer('source_id').notNull(),
    at: text('at').notNull(),
    field: text('field').notNull(),
    before: text('before'),
    after: text('after'),
    size: integer('size').notNull().default(0),
  },
  (t) => [
    index('annotation_log_annotation_idx').on(t.annotationId, t.id),
    index('annotation_log_source_idx').on(t.sourceId, t.id),
  ],
)
export type AnnotationLogRow = typeof annotationLog.$inferSelect

/** Deleted highlights kept for 30 days so they can be restored (migration 512, VRS-002). Device-local. */
export const highlightTrash = table(
  'highlight_trash',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sourceId: integer('source_id').notNull(),
    rowJson: text('row_json').notNull(),
    deletedAt: text('deleted_at').notNull(),
    expiresAt: text('expires_at').notNull(),
  },
  (t) => [index('highlight_trash_expires_idx').on(t.expiresAt)],
)
export type HighlightTrashRow = typeof highlightTrash.$inferSelect

/** Deleted reading sources kept for 30 days as one snapshot (migration 683). Device-local. */
export const sourceTrash = table(
  'source_trash',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sourceId: integer('source_id').notNull(),
    title: text('title').notNull(),
    kind: text('kind').notNull(),
    snapshotJson: text('snapshot_json').notNull(),
    highlightCount: integer('highlight_count').notNull().default(0),
    deletedAt: text('deleted_at').notNull(),
    expiresAt: text('expires_at').notNull(),
    // The workspace the source was in when it was trashed (migration 728). The snapshot keeps the
    // same value inside its JSON, where it is unindexed and not guaranteed to be present; this is
    // the column a listing filters on.
    // Nullable since 816/817: the install's own rows answer null (#8304). A fresh database is
    // built from this file, so the constraint and the default have to be absent here too.
    workspaceId: text('workspace_id'),
  },
  (t) => [
    index('source_trash_expires_idx').on(t.expiresAt),
    index('source_trash_source_idx').on(t.sourceId),
    index('source_trash_workspace_idx').on(t.workspaceId),
  ],
)
export type SourceTrashRow = typeof sourceTrash.$inferSelect

export interface Sq3rQuestionItem {
  id: string
  question: string
  answer: string
  cardId?: number
}

/**
 * Guided SQ3R study session per reading source (Robinson 1946, *Effective Study*):
 * Survey → Question → Read → Recite → Review.
 */
export const sq3rSessions = table(
  'sq3r_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sourceId: integer('source_id')
      .notNull()
      .references(() => sources.id, { onDelete: 'cascade' }),
    surveyHeadings: text('survey_headings', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default([]),
    questions: text('questions', { mode: 'json' })
      .$type<Sq3rQuestionItem[]>()
      .notNull()
      .default([]),
    reciteNotes: text('recite_notes').notNull().default(''),
    completedSteps: text('completed_steps', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default([]),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('sq3r_sessions_source_idx').on(t.sourceId)],
)

/**
 * The book an imported EPUB becomes (18/25 EPB-002, 18/37 VRT-001).
 *
 * One row per source. `direction` is null when the book follows its own text and 'rtl'/'ltr' when the reader has
 * overridden it; null is not a missing value, it is the absence of a decision, so a later import can detect again.
 */
export const readingBooks = table(
  'reading_books',
  {
    sourceId: integer('source_id')
      .primaryKey()
      .references(() => sources.id, { onDelete: 'cascade' }),
    direction: text('direction').$type<'rtl' | 'ltr' | null>(),
    importedAt: text('imported_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('reading_books_updated_idx').on(t.updatedAt)],
)

/**
 * A book's spine, in reading order (18/25 EPB-002). The chapter text is stored per chapter rather than as one blob so
 * the reader can open a chapter without loading the whole book, and so a re-import replaces chapters without
 * rewriting one enormous row.
 */
export const readingBookChapters = table(
  'reading_book_chapters',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sourceId: integer('source_id')
      .notNull()
      .references(() => sources.id, { onDelete: 'cascade' }),
    /** Position in the spine, from 0. The reader's stored position refers to this number. */
    ordinal: integer('ordinal').notNull(),
    /** The spine item id from the package document, kept so a re-import can match chapters. */
    spineId: text('spine_id').notNull(),
    title: text('title').notNull(),
    markdown: text('markdown').notNull(),
    /**
     * The chapter's own headings, as JSON (`BookSection[]` from `reading/book-structure`): the section tree the
     * contents list draws, kept with the chapter instead of being re-read on every open. Null on a row written before
     * the column existed, and on a chapter with no headings; the reader then reads the structure out of `markdown`, so
     * the column never needs a backfill.
     */
    sections: text('sections'),
    /**
     * The depth the book's own navigation document nests this chapter at (0 top level, 1-2 under parts), as JSON is
     * for `sections`: kept with the chapter so the contents tree survives a reload. Null on a row written before the
     * column existed, and on a book with no navigation document; the depth then comes from the chapter's own opening
     * heading, as it always has, so the column never needs a backfill.
     */
    depth: integer('depth'),
  },
  (t) => [uniqueIndex('reading_book_chapters_ordinal_idx').on(t.sourceId, t.ordinal)],
)

/**
 * A fixed-layout book's pages (18/25 EPB-004): the image a person sees, one row each, in reading order.
 *
 * A page is stored whole rather than as a link to the file it came from, because the file is not kept: an import that
 * only remembered the path would have nothing to serve on the next visit. The bytes are bounded before they arrive
 * here (`planPages`: 400 pages, 8 MB each, 200 MB in total), so this table cannot be filled by a book that should have
 * been refused, and `text_layer` keeps whatever text the page document carried so search and listening still have
 * words. The bytes are base64 text for the reason `workspace_file_blobs` is: the schema has no blob column type, and a
 * row that sync and backup serialise as JSON has to survive the round trip.
 */
export const readingBookPages = table(
  'reading_book_pages',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sourceId: integer('source_id')
      .notNull()
      .references(() => sources.id, { onDelete: 'cascade' }),
    /** Position in reading order, from 0. A turn moves this number, never a scroll position. */
    ordinal: integer('ordinal').notNull(),
    /** The page's path inside the archive, kept so a re-import can match pages. */
    href: text('href').notNull(),
    mediaType: text('media_type').notNull(),
    byteLength: integer('byte_length').notNull(),
    /** The page image, exactly as the archive held it, base64. */
    dataBase64: text('data_base64').notNull(),
    textLayer: text('text_layer'),
  },
  (t) => [uniqueIndex('reading_book_pages_ordinal_idx').on(t.sourceId, t.ordinal)],
)
export type ReadingBookPageRow = typeof readingBookPages.$inferSelect

/**
 * Where the reader left off, keyed by source (18/30 RDM-006): a spine ordinal plus a character offset,
 * never a scroll pixel, and - since migration 388 - the document lane's page, fraction and mode beside
 * them.
 *
 * This declares the shape the migrations build, which is the shape production has. It used to declare
 * only the six columns the source lane writes, while 388 had already added `document_id`, `actor_id`,
 * `page`, `fraction`, `page_count` and `mode` to the same table; a `drizzle-kit push` from that
 * narrower declaration would have dropped them. The document lane's own table is
 * `reading_doc_positions` (migration 530), not this one.
 */
export const readingOffsets = table(
  'reading_positions',
  {
    sourceId: integer('source_id')
      .primaryKey()
      .references(() => sources.id, { onDelete: 'cascade' }),
    ordinal: integer('ordinal').notNull().default(0),
    charOffset: integer('char_offset').notNull().default(0),
    percent: real('percent').notNull().default(0),
    device: text('device'),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    /** Migration 388: the document this position belongs to, when the lane reads documents. */
    documentId: integer('document_id'),
    /** Migration 388: who was reading, so two people's positions do not overwrite each other. */
    actorId: text('actor_id'),
    page: integer('page'),
    fraction: real('fraction').default(0),
    pageCount: integer('page_count'),
    mode: text('mode').default('scroll'),
  },
  (t) => [
    index('reading_positions_source_updated_idx').on(t.updatedAt),
    uniqueIndex('reading_positions_doc_actor_uq').on(t.documentId, t.actorId),
    index('reading_positions_actor_updated_idx').on(t.actorId, t.updatedAt),
  ],
)

/**
 * The reader's own settings (18/30 RDM-005): font, size level, line height and direction preference, as one JSON
 * column so an older build can ignore fields it does not know instead of failing to read the row.
 */
/**
 * The bucket a single-device install's reader settings live in (#7771). The same literal
 * `feature_flags` uses for an install that holds no workspace row (migration 761). It is the
 * install's own row and not an install-wide escape hatch: no read path treats it as every workspace.
 */
export const INSTALL_READING_PREFS_WORKSPACE = 'local'

export const readingPrefs = table('reading_prefs', {
  /**
   * Whose settings these are: the workspace id, or `'local'` for a single-device install that holds no
   * workspace row (#7771). The key used to be the literal `'default'`, one row for the whole install,
   * so a member's font and direction choice changed the owner's reading screen and the other way
   * round. Migration 785 moves the existing row onto this key.
   */
  workspaceId: text('workspace_id').primaryKey(),
  settings: text('settings').notNull().default('{}'),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * The reading inbox (spec 18/06 RWF-009, migration 720): what to read later, and why.
 *
 * One row per thing saved. `url` is the address as the person saved it and `urlKey` is its normalized
 * form (CLP-007), which is what a duplicate is decided on; a row that points at a source carries
 * `sourceId` instead. `reason` is one of the four fixed reasons or null, and `readAt` is set when the
 * item is done rather than deleting it. `folder` keeps the bookmarks folder an import came from, for
 * display only.
 */
export const readingQueue = table(
  'reading_queue',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    title: text('title').notNull(),
    url: text('url'),
    urlKey: text('url_key'),
    sourceId: integer('source_id'),
    reason: text('reason').$type<ReadingReason | null>(),
    folder: text('folder'),
    addedAt: text('added_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    readAt: text('read_at'),
    // Nullable since 816/817: the install's own rows answer null (#8304). A fresh database is
    // built from this file, so the constraint and the default have to be absent here too.
    workspaceId: text('workspace_id'),
  },
  (t) => [
    index('reading_queue_reason_idx').on(t.reason),
    uniqueIndex('reading_queue_workspace_url_key_idx').on(t.workspaceId, t.urlKey),
  ],
)
