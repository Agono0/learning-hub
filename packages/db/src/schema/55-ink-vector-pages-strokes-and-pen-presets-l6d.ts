/** Split from schema.ts — // ─── Ink: vector pages, strokes and pen presets (L6d, spec 18/01, migrations 385-386) ─── */

import {
  sqliteTable as table,
  index,
  integer,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'

// ─── Ink: vector pages, strokes and pen presets (L6d, spec 18/01, migrations 385-386) ───

/** One ink page per owner and page number. `pageKey` is `<ownerType>:<ownerId>:<pageNo>`, the sync key. */
export const inkPages = table(
  'ink_pages',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pageKey: text('page_key').notNull(),
    ownerType: text('owner_type').notNull(),
    ownerId: text('owner_id').notNull(),
    pageNo: integer('page_no').notNull().default(0),
    width: real('width').notNull(),
    height: real('height').notNull(),
    background: text('background').notNull().default('blank'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('ink_pages_key_uq').on(t.pageKey),
    index('ink_pages_owner_idx').on(t.ownerType, t.ownerId),
  ],
)
export type InkPageRow = typeof inkPages.$inferSelect

/** One stroke per row, compact core payload. `deletedAt` is a tombstone so sync carries erasure and redo can restore. */
export const inkStrokes = table(
  'ink_strokes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pageKey: text('page_key').notNull(),
    strokeKey: text('stroke_key').notNull(),
    seq: integer('seq').notNull(),
    payloadJson: text('payload_json').notNull(),
    authorId: text('author_id').notNull(),
    createdAt: text('created_at').notNull(),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('ink_strokes_key_uq').on(t.pageKey, t.strokeKey),
    index('ink_strokes_page_seq_idx').on(t.pageKey, t.seq),
  ],
)
export type InkStrokeRow = typeof inkStrokes.$inferSelect

/** Per-user pen presets, synced by `presetKey`. */
export const inkPresets = table(
  'ink_presets',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    presetKey: text('preset_key').notNull(),
    userId: text('user_id').notNull(),
    name: text('name').notNull(),
    tool: text('tool').notNull().default('pen'),
    pattern: text('pattern').notNull().default('solid'),
    width: real('width').notNull(),
    colorSlots: text('color_slots', { mode: 'json' }).$type<string[]>().notNull(),
    pressureEnabled: integer('pressure_enabled', { mode: 'boolean' }).notNull().default(false),
    pressureFloor: real('pressure_floor').notNull().default(0.4),
    sort: integer('sort').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('ink_presets_key_uq')
      .on(t.userId, t.presetKey)
      .where(sql`"deleted_at" IS NULL`),
  ],
)
export type InkPresetRow = typeof inkPresets.$inferSelect

/** Reader highlights (migration 387, spec 18/03): anchored highlights on PDF pages and text blocks, synced by `highlightKey`. */
export const readerHighlights = table(
  'reader_highlights',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    highlightKey: text('highlight_key').notNull(),
    sourceId: integer('source_id').notNull(),
    blockPath: text('block_path').notNull(),
    blockHash: text('block_hash').notNull(),
    quote: text('quote').notNull(),
    anchorJson: text('anchor_json').notNull(),
    color: text('color').notNull().default('yellow'),
    note: text('note'),
    page: integer('page'),
    rectsJson: text('rects_json'),
    status: text('status').notNull().default('ok'),
    authorId: text('author_id').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    deletedAt: text('deleted_at'),
    mergedInto: text('merged_into'),
  },
  (t) => [
    uniqueIndex('reader_highlights_key_uq').on(t.highlightKey),
    index('reader_highlights_source_idx').on(t.sourceId, t.blockPath),
  ],
)
export type ReaderHighlightRow = typeof readerHighlights.$inferSelect

/** Reading positions (migration 530; 388 assumed a table 155 had already made differently, spec 18/02): where each reader stopped in a document, page plus fraction. */
export const readingPositions = table(
  'reading_doc_positions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    documentId: integer('document_id').notNull(),
    actorId: text('actor_id').notNull(),
    page: integer('page').notNull(),
    fraction: real('fraction').notNull().default(0),
    pageCount: integer('page_count'),
    mode: text('mode').notNull().default('scroll'),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('reading_doc_positions_doc_actor_uq').on(t.documentId, t.actorId),
    index('reading_doc_positions_actor_updated_idx').on(t.actorId, t.updatedAt),
  ],
)
export type ReadingPositionRow = typeof readingPositions.$inferSelect

/** Reading bookmarks (migration 389, spec 18/02): the reader's own marks, synced by `bookmarkKey`. */
export const readingBookmarks = table(
  'reading_bookmarks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    bookmarkKey: text('bookmark_key').notNull(),
    documentId: integer('document_id').notNull(),
    page: integer('page').notNull(),
    fraction: real('fraction').notNull().default(0),
    label: text('label'),
    authorId: text('author_id').notNull(),
    createdAt: text('created_at').notNull(),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('reading_bookmarks_key_uq').on(t.bookmarkKey),
    index('reading_bookmarks_doc_idx').on(t.documentId, t.page),
  ],
)
export type ReadingBookmarkRow = typeof readingBookmarks.$inferSelect

/** PDF page text (migration 390, spec 18/02): the extracted text layer with word boxes, one row per page. */
export const pdfPages = table(
  'pdf_pages',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    documentId: integer('document_id').notNull(),
    page: integer('page').notNull(),
    text: text('text').notNull().default(''),
    boxesJson: text('boxes_json'),
    hasText: integer('has_text').notNull().default(1),
    confidence: real('confidence').notNull().default(1),
    state: text('state').notNull().default('text'),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [uniqueIndex('pdf_pages_doc_page_uq').on(t.documentId, t.page)],
)
export type PdfPageRow = typeof pdfPages.$inferSelect

/** PDF document outline (migration 411, spec 18/02 PDF-004): the file's own tree, copied in at ingest. */
export const pdfOutline = table(
  'pdf_outline',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    documentId: integer('document_id').notNull(),
    nodesJson: text('nodes_json').notNull().default('[]'),
    pageCount: integer('page_count'),
    extractedAt: text('extracted_at').notNull(),
  },
  (t) => [uniqueIndex('pdf_outline_doc_uq').on(t.documentId)],
)
export type PdfOutlineRow = typeof pdfOutline.$inferSelect

// ==== lane B3 / spec 33 additions (append-only region) ==========================
// Kept at the tail on purpose: additive only, no edits above this line, so a
// forward merge of main never conflicts with other lanes' schema work.
/**
 * Weekly reflection answers (spec 33, JRA-602; planned there as PLN-251 `reflections`).
 * One row per answered prompt of one week: the prompt text is copied in, so a later
 * prompt-catalog change never moves an answer under a different question. A skipped
 * prompt leaves no row, and an emptied answer deletes its row.
 */
export const journalReflections = table(
  'journal_reflections',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    weekStart: text('week_start').notNull(), // Monday of the week, YYYY-MM-DD
    promptIndex: integer('prompt_index').notNull(), // 0..2 within that week's triple
    promptText: text('prompt_text').notNull(), // the prompt as shown when answered
    answer: text('answer').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('journal_reflections_week_prompt_idx').on(t.weekStart, t.promptIndex)],
)
export type JournalReflectionRow = typeof journalReflections.$inferSelect

/**
 * Journal AI consent (spec 33, JRA-502; migration 260). One row per install, and its
 * absence means off: nothing of a journal entry goes to a provider until the learner
 * opts in here. The row holds only that switch, never any journal text.
 */
export const journalAiConsent = table('journal_ai_consent', {
  id: text('id').primaryKey().default('default'),
  journalText: integer('journal_text', { mode: 'boolean' }).notNull().default(false),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})
export type JournalAiConsentRow = typeof journalAiConsent.$inferSelect
// ==== end lane B3 / spec 33 additions ==========================================
/**
 * Vault key records (migration 313, spec 27 ENC-032/060): one wrapped copy of a vault data key per method.
 * Ciphertext and KDF parameters only. Device-local: on the sync skip list and the backup device-local list.
 */
export const vaultKeyRecords = table(
  'vault_key_records',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    vaultId: text('vault_id').notNull(),
    method: text('method').notNull(),
    kdf: text('kdf').notNull(),
    iterations: integer('iterations').notNull(),
    cipher: text('cipher').notNull(),
    salt: text('salt').notNull(),
    iv: text('iv').notNull(),
    wrapped: text('wrapped').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('vault_key_records_vault_method_uq').on(t.vaultId, t.method)],
)
export type VaultKeyRecordRow = typeof vaultKeyRecords.$inferSelect

/** Vault security settings (migration 314, spec 27 ENC-055/060/066): a device-local singleton, id always 1. */
export const vaultSecuritySettings = table('vault_security_settings', {
  id: integer('id').primaryKey(),
  atRest: text('at_rest').notNull().default('off'),
  atRestParams: text('at_rest_params'),
  atRestJobKind: text('at_rest_job_kind'),
  atRestJobState: text('at_rest_job_state').notNull().default('idle'),
  atRestJobCursor: integer('at_rest_job_cursor').notNull().default(0),
  atRestJobTotal: integer('at_rest_job_total').notNull().default(0),
  recoveryConfirmed: integer('recovery_confirmed').notNull().default(0),
  upgradeOfferedVersion: text('upgrade_offered_version'),
  updatedAt: text('updated_at').notNull(),
})
export type VaultSecuritySettingsRow = typeof vaultSecuritySettings.$inferSelect

/** Vault shred log (migration 315, spec 27 ENC-067): one row per reset, wipe or account delete. */
export const vaultShredLog = table(
  'vault_shred_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    scope: text('scope').notNull(),
    at: text('at').notNull(),
    result: text('result').notNull(),
    failedStep: text('failed_step'),
    // Which vault a run destroyed, and the name the person saw at the time (migration 509).
    vaultId: text('vault_id'),
    vaultName: text('vault_name'),
    // The plan that ran in order, its digest, and the previous row's digest (migration 615):
    // the record is checkable rather than a sentence, and an edited row breaks the chain.
    steps: text('steps'),
    digest: text('digest'),
    prevDigest: text('prev_digest'),
  },
  (t) => [index('vault_shred_log_at_idx').on(t.at)],
)
export type VaultShredLogRow = typeof vaultShredLog.$inferSelect

/**
 * The at-rest conversion log (migration 685, spec 27 ENC-062): one row per enable/disable rewrite
 * run. The job cursor itself lives on the vault_security_settings singleton (migration 314); this
 * log is the durable record of what ran and how it ended, so a finished or failed conversion can be
 * told apart from one that never happened.
 */
export const vaultAtRestLog = table(
  'vault_at_rest_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind').notNull(),
    startedAt: text('started_at').notNull(),
    finishedAt: text('finished_at'),
    total: integer('total').notNull().default(0),
    result: text('result').notNull().default('running'),
  },
  (t) => [index('vault_at_rest_log_started_idx').on(t.startedAt)],
)
export type VaultAtRestLogRow = typeof vaultAtRestLog.$inferSelect

/**
 * The workspace vault epoch (migration 616, spec 27 ENC-294): one row per bump, and the highest row is
 * the epoch in force. A member removal writes a row inside the removal transaction, so the epoch and
 * the removal cannot disagree. It is a record, not encryption: no workspace key is ever created in
 * this tree, workspace content is stored in plain text, and a wrap from an older epoch has nothing to
 * refuse. A removal revokes access by revoking sessions and deleting page grants, and this row says
 * what was written after it.
 */
export const workspaceVaultEpochs = table(
  'workspace_vault_epochs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull(),
    epoch: integer('epoch').notNull(),
    previousEpoch: integer('previous_epoch'),
    /** 'member_removed' | 'custodian_removed' | 'rotation'. */
    reason: text('reason').notNull(),
    actorId: text('actor_id').notNull(),
    /** The person the bump is about, when it is about one. */
    subjectId: text('subject_id'),
    at: text('at').notNull(),
  },
  (t) => [uniqueIndex('workspace_vault_epochs_ws_epoch_uq').on(t.workspaceId, t.epoch)],
)
export type WorkspaceVaultEpochRow = typeof workspaceVaultEpochs.$inferSelect

/**
 * One wrapped key per member and device (migration 616, spec 27 ENC-294), with the epoch it was made
 * under. The name says workspace key, and that is what the spec intends this table to hold, but no
 * workspace key is ever created: the bytes a device writes here are its private vault's wrapped key
 * (`apps/web/src/lib/vault-epoch-reporter.ts`), and nothing opens workspace content with them.
 * Renaming the table to say so is a separate change with its own migration and ADR. The service stores
 * wraps and never a usable copy of a key, so it can delete a wrap but cannot open one. A removal
 * deletes the removed person's wraps and moves everyone else onto the new epoch.
 */
export const workspaceKeyWraps = table(
  'workspace_key_wraps',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    custodianId: text('custodian_id').notNull(),
    deviceId: text('device_id').notNull(),
    epoch: integer('epoch').notNull(),
    wrapped: text('wrapped').notNull(),
    /** True until the custodian confirms by opening it (ENC-293 rule 3). */
    pending: integer('pending').notNull().default(0),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('workspace_key_wraps_uq').on(t.workspaceId, t.custodianId, t.deviceId, t.epoch),
    index('workspace_key_wraps_ws_custodian_idx').on(t.workspaceId, t.custodianId),
  ],
)
export type WorkspaceKeyWrapRow = typeof workspaceKeyWraps.$inferSelect
