/** Split from schema.ts — // ─── Desktop & Mobile Power Tools (M12) ─────────────────────────────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { cards } from './01-content'
import { tags } from './54-capture-inbox-rules-l6-spec-17-25-rls-001-00'

// ─── Desktop & Mobile Power Tools (M12) ───────────────────────────────────────

export const quickCaptures = table(
  'quick_captures',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    text: text('text').notNull(),
    sourceUrl: text('source_url'),
    sourceTitle: text('source_title'),
    tags: text('tags', { mode: 'json' }).$type<string[]>(),
    processed: integer('processed', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    /** Inbox triage (migration 057): 0 new, 1 accepted, 2 deferred, 3 discarded. `processed` mirrors it (true unless 0). */
    triageState: integer('triage_state').default(0),
    /** YYYY-MM-DD, only while triageState is 2. */
    deferredUntil: text('deferred_until'),
    acceptedAt: text('accepted_at'),
    /** `note:<id>` or `card:<id>`; null when accepted before destinations were recorded. */
    acceptedRef: text('accepted_ref'),
    discardedAt: text('discarded_at'),
    /** Inbox rules (migration 230): set by a `pin` action. Nullable with a default, like triageState, so a sync merge of an older device's row (no pinned value) does not fail on NOT NULL; null reads as false. */
    pinned: integer('pinned', { mode: 'boolean' }).default(false),
    /** Inbox rules (migration 230): set by a `file-to-course` action. */
    course: text('course'),
    /** Capture organize (migration 524): slash path such as `bio/unit 1`, null = unfiled. */
    folder: text('folder'),
    /** Capture organize (migration 524): set by the bulk archive of stale captures; null = in the inbox. */
    archivedAt: text('archived_at'),
    /** Offline capture outbox (migration 379): the idempotency key a client sends so a retry stores the capture once. Null for captures made without one. */
    clientId: text('client_id'),
    /** Auto tags (migration 328): which of `tags` a pattern added (shown marked auto). Nullable, no NOT NULL, so an older device's merged row does not fail. */
    autoTags: text('auto_tags', { mode: 'json' }).$type<string[]>(),
    /** Auto tags (migration 328): tags the person removed from this capture, which no pattern adds back. */
    removedTags: text('removed_tags', { mode: 'json' }).$type<string[]>(),
    /** Conversion (migration 619, CNV-001): the per-kind counts the fidelity converter dropped, `{"link":3}`. Null when the row was never converted, which is every hand-typed capture. */
    conversionLoss: text('conversion_loss', { mode: 'json' }).$type<Record<
      string,
      number
    > | null>(),
    /** Conversion (migration 619): `clean`, `lossy` or `degraded`, from the converter's own state. */
    conversionState: text('conversion_state'),
    /** Conversion (migration 619, CNV-007 rule 4): the character count of the page and of the stored text. */
    sourceChars: integer('source_chars'),
    textChars: integer('text_chars'),
    /** Private window (migration 640, CAP-27): the clip was made in an incognito window. Nullable with a default, so an older device's merged row does not fail; null reads as false. */
    privateContext: integer('private_context', { mode: 'boolean' }).default(false),
    /** Provenance (migration 641, CAP-35): written at creation, never updated. All nullable so an older device's merged row does not fail. */
    surface: text('surface'),
    /** The app a share came from; null reads as the unknown app. */
    sourceApp: text('source_app'),
    /** A mail item's sender address. Never the headers. */
    senderAddress: text('sender_address'),
    /** Whose capture this is (#2827, migration 779). Nullable: a row written before the column has no owner, and the read paths treat null as the install owner's rows. */
    ownerId: text('owner_id'),
    /** The name the item should carry (#7589, migration 779), distinct from `sourceTitle`, which is provenance. */
    title: text('title'),
    capturedAt: text('captured_at'),
  },
  (t) => [
    index('quick_captures_processed_idx').on(t.processed),
    index('quick_captures_client_idx').on(t.clientId),
  ],
)

export type QuickCaptureRow = typeof quickCaptures.$inferSelect

/**
 * Idempotency records for capture requests (migration 611, spec 17.8 CRL-001, CRL-003).
 *
 * One row per client generated input id: the item it produced, the hash of what was sent and the
 * extension version that sent it. A repeat inside 30 days answers with the stored item; different
 * content under the same id is a 409. Only the hash is kept, never the capture text, so a row here
 * adds nothing readable to a backup.
 */
export const captureInputs = table(
  'capture_inputs',
  {
    /** The client generated input id (26 character Crockford id, or a client id an older client sends). */
    id: text('id').primaryKey(),
    /** The `quick_captures` row the first request created. */
    itemId: integer('item_id').notNull(),
    contentHash: text('content_hash').notNull(),
    /** The version the sending client named, when it named one (CRL-003 rule 3). */
    clientVersion: text('client_version'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    /** `createdAt` plus 30 days; a repeat after this is a new capture (CRL-001 rule 4). */
    expiresAt: text('expires_at').notNull(),
  },
  (t) => [index('capture_inputs_expiry_idx').on(t.expiresAt)],
)
export type CaptureInputRow = typeof captureInputs.$inferSelect

/**
 * The log of automatic merges (migration 611, spec 17.8 CRL-004): two devices capturing the same URL
 * inside ten minutes make one item, and this row is what makes that reversible for 24 hours.
 *
 * `original` is the second capture as it arrived, so undo can put it back as its own item. Separate
 * from `capture_merges`, which records the manual organize merge and its own 30 day window; two
 * different merges, two different windows, two tables.
 */
export const captureMergeLog = table(
  'capture_merge_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The `quick_captures` row that kept the capture. */
    keptItemId: integer('kept_item_id').notNull(),
    /** The input id the second capture carried, kept so a repeat of it still answers. */
    mergedInputId: text('merged_input_id').notNull(),
    mergedAt: text('merged_at').notNull(),
    /** The second capture as a JSON `CaptureVersion`, which undo restores. */
    original: text('original', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    undoneAt: text('undone_at'),
  },
  (t) => [index('capture_merge_log_kept_idx').on(t.keptItemId)],
)
export type CaptureMergeLogRow = typeof captureMergeLog.$inferSelect

/**
 * The capture email addresses and their aliases (migration 619, spec 17.4 EML-001, 17.12 WFD-007).
 *
 * `local_part` is random and never derived from the account. An alias carries its own destination
 * and tags. `revoked_at` ends an address at once; `expires_at` is the end of the 24 hour grace a
 * rotation gives the old address. The address never goes into an export or a backup file.
 */
export const captureMailAddresses = table(
  'capture_mail_addresses',
  {
    id: text('id').primaryKey(),
    localPart: text('local_part').notNull(),
    label: text('label').notNull(),
    destinationId: text('destination_id'),
    tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
    createdAt: text('created_at').notNull(),
    revokedAt: text('revoked_at'),
    expiresAt: text('expires_at'),
    /** When the person was last told mail was held (migration 631); null when never. */
    lastNotifiedAt: text('last_notified_at'),
    /** Whose mail this address files for (migration 789); null on rows written before it. */
    ownerId: text('owner_id'),
  },
  (t) => [uniqueIndex('capture_mail_addresses_local_idx').on(t.localPart)],
)
export type CaptureMailAddressRow = typeof captureMailAddresses.$inferSelect

/** Sender allow and block rules (migration 619): a full address or a domain, one list per kind. */
export const captureMailRules = table(
  'capture_mail_rules',
  {
    rule: text('rule').notNull(),
    kind: text('kind').$type<'allow' | 'block'>().notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.kind, t.rule] })],
)

/**
 * Every message the receiver took or held (migration 619). The pair (address, message id) is the
 * duplicate key, and the rows are what the daily and hourly limits count. `capture_id` is set only
 * for a message that became a capture; a held message is not a capture.
 */
export const captureMailMessages = table(
  'capture_mail_messages',
  {
    addressId: text('address_id').notNull(),
    messageId: text('message_id').notNull(),
    sender: text('sender').notNull(),
    byteSize: integer('byte_size').notNull(),
    receivedAt: text('received_at').notNull(),
    outcome: text('outcome').$type<'captured' | 'held'>().notNull(),
    captureId: integer('capture_id'),
  },
  (t) => [
    primaryKey({ columns: [t.addressId, t.messageId] }),
    index('capture_mail_messages_received_idx').on(t.receivedAt),
  ],
)

/**
 * Mail held over a limit (migration 619). Kept apart from `quick_captures` so it is never counted as one.
 *
 * A resolved row keeps the record and not the message: release and delete both clear `body` and
 * `subject`, because after a release the content lives in the capture it made (#7958).
 */
export const captureMailHeld = table(
  'capture_mail_held',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    addressId: text('address_id').notNull(),
    messageId: text('message_id').notNull(),
    sender: text('sender').notNull(),
    subject: text('subject').notNull(),
    body: text('body').notNull(),
    byteSize: integer('byte_size').notNull(),
    reason: text('reason').notNull(),
    receivedAt: text('received_at').notNull(),
    releasedAt: text('released_at'),
    deletedAt: text('deleted_at'),
  },
  (t) => [index('capture_mail_held_open_idx').on(t.releasedAt, t.deletedAt)],
)
export type CaptureMailHeldRow = typeof captureMailHeld.$inferSelect

/** What the receiver refused, for the repeated abuse report (migration 619). No content, only the kind and the time. */
export const captureMailEvents = table(
  'capture_mail_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind')
      .$type<'blocked-sender' | 'unauthorized' | 'burst' | 'policy-violated'>()
      .notNull(),
    at: text('at').notNull(),
  },
  (t) => [index('capture_mail_events_at_idx').on(t.at)],
)

export const cardEmbeddings = table(
  'card_embeddings',
  {
    cardId: integer('card_id')
      .primaryKey()
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    embedding: text('embedding', { mode: 'json' }).$type<number[]>().notNull(),
    model: text('model').notNull().default('all-MiniLM-L6-v2'),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('card_embeddings_model_idx').on(t.model)],
)

/**
 * Omniverse embeddings (migration 019): one vector per (kind, refId) across
 * every knowledge surface — notes, cards, lessons, highlights, journal, ideas…
 * Vectors are produced on-device (MiniLM via transformers.js) and never leave
 * the machine; the table is a cache, safe to rebuild at any time.
 *
 * `workspace_id` is the workspace of the row the vector points at, read from that row when the
 * vector is written (migration 819, #8462). Without it a `refId` from another workspace was stored
 * and answered like any other, because a number carries no workspace and nothing on the row could
 * say whose it was. Nullable: the install's own rows carry null, and so does every vector written
 * before the column existed until the migration fills it from the source row.
 */
export const embeddings = table(
  'embeddings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind').notNull(),
    refId: integer('ref_id').notNull(),
    workspaceId: text('workspace_id'),
    dim: integer('dim').notNull(),
    vector: text('vector', { mode: 'json' }).$type<number[]>().notNull(),
    model: text('model').notNull().default('all-MiniLM-L6-v2'),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('embeddings_kind_ref_idx').on(t.kind, t.refId),
    index('embeddings_kind_model_idx').on(t.kind, t.model),
    index('embeddings_workspace_kind_idx').on(t.workspaceId, t.kind),
  ],
)
