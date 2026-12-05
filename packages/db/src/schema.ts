import type { LearnerProfile } from '@learning-hub/core/learner-profile/index'
/**
 * Learning HUB — complete SQLite schema (Drizzle ORM).
 * Dates are ISO-8601 strings; JSON payloads use text({ mode: 'json' }).
 * Append-only event tables are NEVER mutated — stats derive via SQL views.
 */
import {
  index,
  integer,
  primaryKey,
  real,
  sqliteTable as table,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'
import type { Scene } from '@learning-hub/core/ambient/scene'
import type {
  AIProvider,
  CardContent,
  CardFormat,
  Confidence,
  FrictionTrigger,
  HighlightTriage,
  IdeaLinkType,
  IdeaStage,
  NoteLinkType,
  PARStatus,
  QuestItem,
  SourceKind,
  XPSource,
} from '@learning-hub/core/types'
import type {
  BinauralMode,
  HandsFreeGradeEvent,
  TmrEarcon,
} from '@learning-hub/core/circadian/index'
import type { DebateTurn } from '@learning-hub/core/dialectic/index'
import type { SpatialLocus } from '@learning-hub/core/spatial/types'
import type { SyncMode } from '@learning-hub/core/local-sync/settings'
import type { LhcfCourse, LhcfLesson } from '@learning-hub/core/curriculum'
import type { MergeRecord } from '@learning-hub/core/capture/organize-merge'
import type { RememberedColumn } from '@learning-hub/core/databases/import-mapping-memory'
import type { ExamQuestionSource } from '@learning-hub/core/exam-attribution'
import type { ExamBlueprintProvenance } from '@learning-hub/core/exam-blueprints'
import type {
  ExamPassageAtVersion,
  ExamPassageFootnote,
  ExamPassageLanguage,
  ExamQuestionAtVersion,
  ExamQuestionLevel,
  ExamQuestionPayload,
  ExamQuestionType,
  ExamTextDirection,
} from '@learning-hub/core/exam-corpus'
import type { CanvasDoc } from '@learning-hub/core/vault/canvas-model'
import type {
  ExamAnswerRecord,
  ExamPaper,
  ExamProfileConfig,
  OralRetention,
  OralRubric,
  OralRubricMark,
  PaperScore,
} from '@learning-hub/core/exam-profiles'
import type { DiacriticsPolicy as ExamDiacriticsPolicy } from '@learning-hub/core/exam-sim/answer-policy'
import type { ExamPackState } from '@learning-hub/core/exam-packs'
import type { AcademicPeriodDraft } from '@learning-hub/core/exam-dates'

// ─── Content ────────────────────────────────────────────────────────────────

export const notes = table(
  'notes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    title: text('title').notNull(),
    content: text('content').notNull().default(''), // markdown
    supertag: text('supertag'), // typed note template (Tana-style)
    fields: text('fields', { mode: 'json' }).$type<Record<string, string>>(),
    status: text('status').$type<PARStatus>().notNull().default('inbox'),
    deckId: integer('deck_id'), // optional home deck for generated cards
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('notes_status_idx').on(t.status)],
)

/** Directed wiki-links between notes, with the WHY context (Zettelkasten). */
export const noteLinks = table(
  'note_links',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    fromNoteId: integer('from_note_id').notNull(),
    toNoteId: integer('to_note_id').notNull(),
    type: text('type').$type<NoteLinkType>().notNull().default('related'),
    context: text('context'), // WHY the connection matters (Zettelkasten rule)
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('note_links_from_idx').on(t.fromNoteId), index('note_links_to_idx').on(t.toNoteId)],
)

/** RemNote pattern: any note bullet can BE a card and stays linked. */
export const noteBullets = table(
  'note_bullets',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    noteId: integer('note_id').notNull(),
    content: text('content').notNull(),
    position: integer('position').notNull().default(0),
    cardId: integer('card_id'), // set when the bullet becomes a card
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('note_bullets_note_idx').on(t.noteId)],
)

/** Card containers (Anki-style decks, unique by name). */
export const decks = table(
  'decks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    description: text('description'),
    emoji: text('emoji').default('📚'),
    /** Whether the deck may leave the app as a file (spec PRK-002); defaults to allowed. */
    exportable: integer('exportable', { mode: 'boolean' }).notNull().default(true),
    /** Optional per-deck retention override in [0.5, 0.97]; null inherits global setting. */
    desiredRetention: real('desired_retention'),
    /**
     * Per-deck delayed feedback (Butler & Roediger 2008 — delayed feedback beat
     * immediate feedback for final-test performance): when on, the review flow
     * hides the answer until the grade is committed blind and the blind-graded
     * misses (revlog rating 1–2 in the last 24h) surface for restudy at the
     * start of the next session. Off by default.
     */
    delayedFeedback: integer('delayed_feedback', { mode: 'boolean' }).notNull().default(false),
    // The preset this deck follows, or null when it carries its own values (RSD-001).
    presetId: integer('preset_id'),
    /** Optional per-deck 21-parameter FSRS-6 weight vector; null inherits global weights. */
    fsrsWeights: text('fsrs_weights', { mode: 'json' }).$type<number[]>(),
    /** Deck options (spec 10, migration 094). See core deck-options for each rule. */
    maxReviewsPerDay: integer('max_reviews_per_day'),
    newCardsIgnoreReviewCap: integer('new_cards_ignore_review_cap', {
      mode: 'boolean',
    }).default(false),
    maxIntervalDays: integer('max_interval_days'),
    newCardOrder: text('new_card_order').default('added'),
    siblingHoldDays: integer('sibling_hold_days').default(1),
    easyWeekdays: integer('easy_weekdays').default(0),
    /**
     * The day this deck comes back from a pause (spec 10.35 CFD-001), `YYYY-MM-DD` in the owner's
     * calendar, or null when the deck is not paused. A pause is a filter: no card row changes.
     */
    pausedUntil: text('paused_until'),
    /**
     * The learner's own daily review target for this deck (spec 10.110 DGT-001), or null when the
     * deck has none. Aspirational: it never raises the day's work and missing it changes nothing.
     */
    dailyGoal: integer('daily_goal'),
    /**
     * The deck's weekly pattern of normal, lighter and rest days (spec 10.84 LWD-001), as seven JSON
     * marks, or null for the default (every day normal). Pacing only: no card row changes.
     */
    weeklyPattern: text('weekly_pattern'),
    /** A palette id from `@learning-hub/core/decks/color`, or null for none (spec 10.100 DCL-001). */
    color: text('color'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('decks_name_idx').on(t.name)],
)

/**
 * A saved custom selection (spec 10.111 FDK-001): the builder's own query parameters under a name.
 * Membership is recomputed at every open; nothing here holds a card list.
 */
export const savedSelections = table(
  'saved_selections',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    query: text('query', { mode: 'json' }).$type<Record<string, string>>().notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [uniqueIndex('saved_selections_name_idx').on(t.name)],
)

/**
 * A named set of deck options a deck can point at (spec 10.101 RSD-001, DKC-002). One row is the
 * default, seeded by migration 456; a deck that points at a preset follows its later edits.
 */
/**
 * The way back from a settings reset (spec 10.101 RSD-001.7): the option values and preset pointer a
 * deck had before the reset, so the undo restores the prior detached state. Deletes with the deck.
 */
export const deckSettingsUndos = table('deck_settings_undos', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  deckId: integer('deck_id')
    .notNull()
    .references(() => decks.id, { onDelete: 'cascade' }),
  previous: text('previous', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
  presetIdBefore: integer('preset_id_before'),
  createdAt: text('created_at').notNull(),
})

export const deckPresets = table('deck_presets', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  /** Identity a sync recognises: `default` for the seeded row, `name:<normalized>` otherwise. */
  presetKey: text('preset_key'),
  name: text('name').notNull(),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
  maxReviewsPerDay: integer('max_reviews_per_day'),
  newCardsIgnoreReviewCap: integer('new_cards_ignore_review_cap', { mode: 'boolean' })
    .notNull()
    .default(false),
  maxIntervalDays: integer('max_interval_days'),
  newCardOrder: text('new_card_order').notNull().default('added'),
  siblingHoldDays: integer('sibling_hold_days').notNull().default(1),
  easyWeekdays: integer('easy_weekdays').notNull().default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

/**
 * What a card used to say (spec 10.106 CVH-001): the content an edit replaced, its format, who
 * changed it and why. Never scheduling state; deletes with the card.
 */
export const cardContentVersions = table(
  'card_content_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardId: integer('card_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    author: text('author'),
    content: text('content', { mode: 'json' }).notNull(),
    format: text('format').$type<CardFormat>().notNull(),
    source: text('source').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('card_content_versions_card_idx').on(t.cardId, t.createdAt)],
)

/** Reviewable cards with their full FSRS-6 memory state. */
export const cards = table(
  'cards',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    deckId: integer('deck_id')
      .notNull()
      .references(() => decks.id, { onDelete: 'cascade' }),
    noteId: integer('note_id'),
    bulletId: integer('bullet_id'),
    type: text('type').$type<CardFormat>().notNull(),
    content: text('content', { mode: 'json' }).$type<CardContent>().notNull(),
    tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
    source: text('source'), // where it came from (pdf, ai, manual…)
    skillId: integer('skill_id'), // curriculum link
    /** Stable origin key, e.g. `lhcf:<course>/<lesson>/<n>` — re-imports update the card in place (keeping FSRS state). */
    sourceKey: text('source_key'),
    /**
     * The learner's own note on this card (spec 10.47 PNT-001), or null. A margin, not content: it
     * never enters `content`, so no format renderer, computation or share reads it.
     */
    note: text('note'),
    suspended: integer('suspended', { mode: 'boolean' }).notNull().default(false),
    buryUntil: text('bury_until'), // sibling burying
    // ── FSRS-6 memory state (ts-fsrs Card serialized) ──
    due: text('due').notNull(), // ISO
    stability: real('stability').notNull().default(0),
    difficulty: real('difficulty').notNull().default(0),
    elapsedDays: integer('elapsed_days').notNull().default(0),
    scheduledDays: integer('scheduled_days').notNull().default(0),
    reps: integer('reps').notNull().default(0),
    lapses: integer('lapses').notNull().default(0),
    state: integer('state').notNull().default(0), // 0 New 1 Learning 2 Review 3 Relearning
    lastReview: text('last_review'),
    learningStep: integer('learning_step').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('cards_due_idx').on(t.due),
    index('cards_deck_idx').on(t.deckId),
    index('cards_state_idx').on(t.state),
    index('cards_suspended_due_idx').on(t.suspended, t.due),
    uniqueIndex('cards_source_key_idx').on(t.sourceKey),
  ],
)

/** Anki-compatible append-only review log. id = epoch ms of the review. */
/**
 * The undo journal for find and replace across cards (spec 10.99 FNR-001.4): one row per replacement,
 * holding the field and, per card, the content it had before. Undo replays the row, so a bulk text
 * replacement is one reversible step. `log_line` is the change-log entry by shape, never the strings.
 */
export const cardReplaceUndos = table('card_replace_undos', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  field: text('field').notNull(),
  count: integer('count').notNull(),
  logLine: text('log_line').notNull(),
  payload: text('payload').notNull(),
  createdAt: text('created_at').notNull(),
  undoneAt: text('undone_at'),
})

export const revlog = table(
  'revlog',
  {
    id: integer('id').primaryKey(), // epoch ms — like Anki
    cardId: integer('card_id').notNull(),
    rating: integer('rating').notNull(), // 1 Again / 2 Hard / 3 Good / 4 Easy
    state: integer('state').notNull(), // state BEFORE review
    elapsedDays: integer('elapsed_days').notNull(),
    scheduledDays: integer('scheduled_days').notNull(),
    timeMs: integer('time_ms').notNull(),
    confidence: integer('confidence').$type<Confidence>().notNull().default(1),
    retrievability: real('retrievability'), // Feature 10 (Addon 10)
    reviewedAt: text('reviewed_at').notNull(), // ISO
    /** The zone offset active at review time, so a day audit reads as recorded (TZX-001.6). */
    zoneOffsetMinutes: integer('zone_offset_minutes'),
  },
  (t) => [index('revlog_card_idx').on(t.cardId), index('revlog_time_idx').on(t.reviewedAt)],
)

/**
 * Append-only undo tombstones for `revlog` (preserves Hard Rule #8: `revlog`
 * itself is never DELETEd or UPDATEd; derived views and FSRS optimizers filter
 * out `revlog.id IN (SELECT revlog_id FROM revlog_undos)`).
 */
export const revlogUndos = table(
  'revlog_undos',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    revlogId: integer('revlog_id').notNull(),
    cardId: integer('card_id').notNull(),
    undoneAt: text('undone_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('revlog_undos_revlog_idx').on(t.revlogId),
    index('revlog_undos_card_idx').on(t.cardId),
  ],
)

/** Registry of image files stored in the images dir on disk (or in `data` as base64). */
export const images = table('images', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  filename: text('filename').notNull(),
  mime: text('mime').notNull(),
  data: text('data'), // base64-encoded image bytes (uploads persisted in the DB)
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

// ─── Memory systems ─────────────────────────────────────────────────────────

export const palaces = table('palaces', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  description: text('description'),
  layout: text('layout', { mode: 'json' }).$type<{ rooms: { name: string; emoji: string }[] }>(),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Memory-palace loci: one named object per room slot, optionally card-linked. */
export const palaceItems = table(
  'palace_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    palaceId: integer('palace_id')
      .notNull()
      .references(() => palaces.id, { onDelete: 'cascade' }),
    lociIndex: integer('loci_index').notNull(),
    name: text('name').notNull(), // the object at this locus
    vividImage: text('vivid_image'), // user's encoded image description
    cardId: integer('card_id'),
  },
  (t) => [index('palace_items_palace_idx').on(t.palaceId)],
)

/** Major system / PAO code tables (user-configurable, seeded with defaults). */
export const mnemonicTables = table(
  'mnemonic_tables',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind').notNull(), // 'major' | 'pao' | 'dominic'
    code: text('code').notNull(), // e.g. '35' or '07'
    person: text('person'),
    action: text('action'),
    object: text('object'),
    word: text('word'),
    image: text('image'),
  },
  (t) => [uniqueIndex('mnemonic_kind_code_idx').on(t.kind, t.code)],
)

// ─── Reading pipeline ───────────────────────────────────────────────────────

export const sources = table(
  'sources',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind').$type<SourceKind>().notNull(),
    title: text('title').notNull(),
    url: text('url'),
    content: text('content').notNull(), // extracted full text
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
    workspaceId: text('workspace_id').notNull().default('local'),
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
  },
  (t) => [
    index('source_trash_expires_idx').on(t.expiresAt),
    index('source_trash_source_idx').on(t.sourceId),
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
 * Where the reader left off in a *source*, one row per source (18/30 RDM-006): a spine ordinal plus a
 * character offset, never a scroll pixel. Distinct accessor from the document-based `readingPositions`
 * above (migration 388): the two lanes wrote the same table name with different shapes, and this one is
 * the older contract still used by `repos/reading-book.ts`. Its lane has to move onto the document shape.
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
  },
  (t) => [index('reading_positions_source_updated_idx').on(t.updatedAt)],
)

/**
 * The reader's own settings (18/30 RDM-005): font, size level, line height and direction preference, as one JSON
 * column so an older build can ignore fields it does not know instead of failing to read the row.
 */
export const readingPrefs = table('reading_prefs', {
  id: text('id').primaryKey().default('default'),
  settings: text('settings').notNull().default('{}'),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

// ─── Curriculum ─────────────────────────────────────────────────────────────

/** Catalog groups of courses (e.g. "Data"); `slug` makes imports idempotent. */
export const tracks = table(
  'tracks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    slug: text('slug'), // LHCF track key (slugified track name); null for legacy rows
    title: text('title').notNull(),
    description: text('description'),
    emoji: text('emoji').default('🎯'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('tracks_slug_idx').on(t.slug)],
)

/** Curriculum tree: courses group units inside a track. */
export const courses = table(
  'courses',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    trackId: integer('track_id')
      .notNull()
      .references(() => tracks.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    order: integer('order').notNull().default(0),
    // ── LHCF (null for legacy / hand-built courses) ──
    slug: text('slug'), // upsert key: re-importing the same slug updates in place
    subtitle: text('subtitle'),
    emoji: text('emoji'),
    level: text('level'), // beginner|intermediate|advanced
    language: text('language'),
    estHours: real('est_hours'),
    /** The full validated LHCF document — exact export + fields without columns. */
    spec: text('spec', { mode: 'json' }).$type<LhcfCourse>(),
    /** Deck holding this course's exercise cards. */
    deckId: integer('deck_id'),
    /** Who may enrol: open, by invite or by teacher approval (LMS-083). */
    enrollmentMode: text('enrollment_mode')
      .$type<'open' | 'invite' | 'approval'>()
      .notNull()
      .default('open'),
    /** The course's own end date, named when an extension would pass it (LMS-168 rule 7). */
    endsAt:
      integer(
        'ends_at',
      ) /** Retiring is a state change with a reason and a date; the row stays (LMS-176). */,
    retiredAt: integer('retired_at'),
    retiredReason: text('retired_reason'),
    retiredBy: text('retired_by'),
    /** The course this one was copied from, so a repeated run is visible (LMS-177). */
    copiedFromId: integer('copied_from_id'),

    /** A course is listed and enrolable only once published; null means draft. */
    publishedAt: integer('published_at'),
    /** Archived after enrolment: progress stays readable, new lessons do not open. */
    archivedAt: integer('archived_at'),
    /** The course's late policy, stated on every assignment page before any deadline (LMS-094). */
    latePolicyKind: text('late_policy_kind')
      .$type<'none' | 'deduct_per_day' | 'cutoff' | 'feedback_only'>()
      .notNull()
      .default('none'),
    lateDeductionPerDay: integer('late_deduction_per_day'),
    lateCutoffAt: integer('late_cutoff_at'),
    lateRounding: text('late_rounding')
      .$type<'round' | 'floor' | 'ceil'>()
      .notNull()
      .default('round'),
    /**
     * The teaching system this course teaches with (`packages/core/src/teaching-systems`).
     * Null = the app's own queue, which is what every course did before that layer existed.
     */
    teachingSystem: text('teaching_system'),
    /** The course's own field overrides on top of its system, validated by `mergeTeachingConfig`. */
    teachingConfig: text('teaching_config', { mode: 'json' }).$type<Record<string, unknown>>(),
    updatedAt: text('updated_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('courses_track_idx').on(t.trackId), uniqueIndex('courses_slug_idx').on(t.slug)],
)

/**
 * One learner's teaching adaptations in one course (spec: the teaching-systems layer).
 *
 * The same record holds both halves of an adaptation, because a settings page with two places that
 * change the same thing is how a setting ends up looking wired when it is not:
 *
 *   teaching      the field patch applied above the course's own choice (`TeachingConfigPatch`)
 *   presentation  what the session shows rather than does: compact mode, the warm-up phase
 *
 * A row is the learner's own: written by the learner for themselves, never by a course owner on
 * their behalf, and never read into a course view. Deleting it returns them to the course default.
 */
export const courseTeachingAdaptations = table(
  'course_teaching_adaptations',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    /** `{ teaching: TeachingConfigPatch, presentation: {...} }` — validated on write, never trusted. */
    adaptations: text('adaptations', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    /** The profile that produced it, for the learner's own "why" line. Never a diagnosis. */
    label: text('label'),
    updatedAt: text('updated_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('course_teaching_adaptations_user_idx').on(t.courseId, t.userId)],
)

/** Curriculum tree: units group lessons inside a course. */
export const units = table(
  'units',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    order: integer('order').notNull().default(0),
    slug: text('slug'), // LHCF module slug (unique within its course)
    description: text('description'),
  },
  (t) => [index('units_course_idx').on(t.courseId)],
)

/** Curriculum leaves: lessons with a measurable Bloom-verb objective. */
export const lessons = table(
  'lessons',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    unitId: integer('unit_id')
      .notNull()
      .references(() => units.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    type: text('type').notNull().default('concept'), // concept|reading|video|exercise|quiz|project|capstone
    objective: text('objective'), // measurable, one Bloom verb
    bloomVerb: text('bloom_verb'),
    content: text('content', { mode: 'json' }).$type<LessonContent>(),
    skillId: integer('skill_id'),
    order: integer('order').notNull().default(0),
    completedAt: text('completed_at'),
    slug: text('slug'), // LHCF lesson slug (unique within its course)
    estMinutes: integer('est_minutes'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('lessons_unit_idx').on(t.unitId)],
)

/**
 * Lesson payload. Legacy lessons only have `body`; LHCF lessons carry their
 * full study material. `cardIds` are the lesson's exercise cards, in order.
 */
export type LessonContent = {
  body: string
  cardIds?: number[]
  quiz?: unknown
} & Partial<
  Pick<
    LhcfLesson,
    'summary' | 'theory' | 'workedExamples' | 'keyTerms' | 'resources' | 'reflection' | 'skills'
  >
>

/** Skill-tree nodes; each gets its own BKT + Elo mastery row. */
export const skills = table(
  'skills',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    description: text('description'),
    trackId: integer('track_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('skills_name_idx').on(t.name)],
)

/** prerequisite DAG: `from` must be mastered before `to` unlocks */
export const skillEdges = table(
  'skill_edges',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    fromSkillId: integer('from_skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    toSkillId: integer('to_skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
  },
  (t) => [uniqueIndex('skill_edges_pair_idx').on(t.fromSkillId, t.toSkillId)],
)

/** Per-skill mastery state: BKT pKnown, attempt stats and puzzle-Elo. */
export const mastery = table(
  'mastery',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    skillId: integer('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    pKnown: real('p_known').notNull().default(0.1), // BKT
    attempts: integer('attempts').notNull().default(0),
    correct: integer('correct').notNull().default(0),
    elo: real('elo').notNull().default(1000), // puzzle-Elo ladder
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('mastery_skill_idx').on(t.skillId)],
)

/**
 * The reminder cadence a learner tuned for one exam date (spec 24.13 ARE-158,
 * 24.53 ARE-426). No row means the default cadence (7 and 1 days plus the
 * same-day morning); a stored row is the whole cadence and overrides the
 * default, never the other way (ARE-426 rule 5).
 */
export const examDateReminderSettings = table('exam_date_reminder_settings', {
  examDateId: integer('exam_date_id').primaryKey(),
  /** Days-before milestones the learner picked, JSON number array. */
  milestones: text('milestones', { mode: 'json' }).$type<number[]>().notNull(),
  /** The same-day morning reminder switch. */
  morningOf: integer('morning_of', { mode: 'boolean' }).notNull().default(true),
  /** Wall clock the reminders fire at, HH:MM in the date's zone. */
  morningTime: text('morning_time').notNull().default('08:00'),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * One pending or settled exam reminder (spec 24.13 ARE-158). A row is the
 * schedule the learner can read ("what will fire and when"); the state moves
 * pending -> delivered or pending -> suppressed and never back, so a milestone
 * fires once per exam (ARE-158 acceptance). `exam_date_id` is a soft reference,
 * like `exam_dates.profile_id`: a deleted date's rows are removed by the
 * reconcile, not by a cascade.
 */
export const examDateReminders = table(
  'exam_date_reminders',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    examDateId: integer('exam_date_id').notNull(),
    /** Stable id of the instance within the date: `milestone-7` or `morning-of`. */
    reminderKey: text('reminder_key').notNull(),
    kind: text('kind').$type<'milestone' | 'morning_of'>().notNull(),
    /** Days before the exam a milestone fires; 0 for the morning-of. */
    daysBefore: integer('days_before').notNull(),
    /** The instant it fires, ISO. Moves when the date or the cadence moves. */
    dueAt: text('due_at').notNull(),
    /** Days left when it fires, for the banner (ARE-158 rule 2). */
    daysLeft: integer('days_left').notNull(),
    /** The exam's own clock on the day, for the morning-of notice (ARE-426 rule 2). */
    examTime: text('exam_time'),
    state: text('state')
      .$type<'pending' | 'delivered' | 'suppressed'>()
      .notNull()
      .default('pending'),
    /** The delivery decision that settled it, once settled. */
    decision: text('decision'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('exam_date_reminders_key_idx').on(t.examDateId, t.reminderKey),
    index('exam_date_reminders_state_due_idx').on(t.state, t.dueAt),
  ],
)

/** Countdown anchors that drive exam-day / cram planning. */
export const examDates = table('exam_dates', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  courseId: integer('course_id'),
  title: text('title').notNull(),
  date: text('date').notNull(), // ISO date
  // spec 24/06 ARE-080: the columns below are additive; pre-24/06 rows read as
  // an untimed, unzoned, unlinked date.
  /** Start clock, HH:MM in `zoneId`; null for an all-day date. */
  time: text('time'),
  /** IANA zone the date is read in; null follows the reader's zone. */
  zoneId: text('zone_id'),
  /** The exam profile this date sits for (ARE-080 rule 2). */
  profileId: integer('profile_id'),
  /** Workspace that shared this date; members see it read-only (ARE-080 rule 3). */
  workspaceId: text('workspace_id'),
  notes: text('notes').notNull().default(''),
  /** Relative weight when one plan splits capacity across exams (ARE-082 rule 3). */
  weight: integer('weight').notNull().default(1),
  /** Set when the date passed and the row moved to history (ARE-082 rule 4). */
  archivedAt: text('archived_at'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * Per-lesson study progress (Coursera-style "in progress / completed"), one row per learner per lesson.
 * `lessons.completedAt` is kept in sync for older readers (quests, achievements).
 */
export const lessonProgress = table(
  'lesson_progress',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /**
     * The learner this progress belongs to. Nullable only for rows written before migration 503 that
     * could not be attributed: a lesson belongs to a course, many learners enrol on a course, so an
     * unattributed row cannot be assigned to any of them without inventing an owner. Learner-scoped
     * reads never see a null row; user_id becomes NOT NULL once the unattributed rows are drained.
     */
    userId: text('user_id'),
    lessonId: integer('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    status: text('status').$type<'in_progress' | 'completed'>().notNull().default('in_progress'),
    startedAt: text('started_at').notNull(),
    completedAt: text('completed_at'),
    timeSpentSec: integer('time_spent_sec').notNull().default(0),
    /** Exercises answered in this lesson (all attempts) and how many fully correct. */
    attempts: integer('attempts').notNull().default(0),
    correct: integer('correct').notNull().default(0),
    /** Latest self-explanation answers (reflection prompts), in order. */
    reflections: text('reflections', { mode: 'json' }).$type<string[]>(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('lesson_progress_lesson_idx').on(t.lessonId),
    uniqueIndex('lesson_progress_user_lesson_idx').on(t.userId, t.lessonId),
  ],
)

/** Hyperskill-style project stages of an LHCF course (one row per stage). */
export const courseProjectStages = table(
  'course_project_stages',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    projectSlug: text('project_slug').notNull(),
    projectTitle: text('project_title').notNull(),
    stageSlug: text('stage_slug').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    checklist: text('checklist', { mode: 'json' }).$type<string[]>().notNull().default([]),
    /** Ticked checklist items (parallel to `checklist`). */
    checked: text('checked', { mode: 'json' }).$type<boolean[]>().notNull().default([]),
    order: integer('order').notNull().default(0),
    completedAt: text('completed_at'),
  },
  (t) => [
    index('course_project_stages_course_idx').on(t.courseId),
    uniqueIndex('course_project_stages_key_idx').on(t.courseId, t.projectSlug, t.stageSlug),
  ],
)

/** Final-exam attempts of an LHCF course (append-only). */
export const courseExamAttempts = table(
  'course_exam_attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    /** 0..1 fraction of points earned. */
    score: real('score').notNull(),
    passed: integer('passed', { mode: 'boolean' }).notNull(),
    /** Per-question score, in exam order. */
    results: text('results', { mode: 'json' }).$type<number[]>().notNull().default([]),
    takenAt: text('taken_at').notNull(),
    /** The bank and version this attempt was graded against, when the exam drew from one (LMS-210). */
    bankId: integer('bank_id'),
    bankVersion: integer('bank_version'),
  },
  (t) => [index('course_exam_attempts_course_idx').on(t.courseId)],
)

/**
 * A bank of exam questions that more than one course can draw from (LMS-210). The bank belongs to
 * the author who created it, holds items with their own stable keys, and moves a version forward on
 * every edit. A course references the bank through a pin, never a copy: it reads the items as they
 * were at the version it pinned, so a later edit does not reach it until the author accepts it.
 */
export const questionBanks = table(
  'question_banks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The author who owns the bank. Sharing it with another author is an explicit act (rule 7). */
    ownerId: text('owner_id').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    /** The newest version; every item edit, addition and removal moves it forward by one. */
    version: integer('version').notNull().default(1),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('question_banks_owner_idx').on(t.ownerId)],
)

/** One question in a bank. `key` is stable for the life of the bank; a pin refers to it. */
export const questionBankItems = table(
  'question_bank_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    bankId: integer('bank_id')
      .notNull()
      .references(() => questionBanks.id, { onDelete: 'cascade' }),
    key: text('item_key').notNull(),
    /** The exercise itself, in the practice schema (mcq, true_false, numeric, free text…). */
    exercise: text('exercise', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    position: integer('position').notNull().default(0),
    /** The bank version this item's current wording and answer arrived at (rule 6). */
    version: integer('version').notNull().default(1),
    /** Set when the author removed it. A removed item is archived, never deleted (rule 5). */
    archivedAt: integer('archived_at'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [uniqueIndex('question_bank_items_key_idx').on(t.bankId, t.key)],
)

/** The bank as it stood at one version: what a course pinned, frozen (rule 4). */
export const questionBankVersions = table(
  'question_bank_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    bankId: integer('bank_id')
      .notNull()
      .references(() => questionBanks.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    /** `[{ key, exercise, position }]` in bank order, archived items left out. */
    snapshot: text('snapshot', { mode: 'json' })
      .$type<{ key: string; exercise: Record<string, unknown>; position: number }[]>()
      .notNull(),
    /** What changed, in the author's words ("answer fixed", "item removed"). */
    note: text('note'),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('question_bank_versions_idx').on(t.bankId, t.version)],
)

/** The version of a bank one course reads from. One bank per course; no row means no bank. */
export const courseQuestionBankPins = table('course_question_bank_pins', {
  courseId: integer('course_id')
    .primaryKey()
    .references(() => courses.id, { onDelete: 'cascade' }),
  bankId: integer('bank_id')
    .notNull()
    .references(() => questionBanks.id, { onDelete: 'restrict' }),
  pinnedVersion: integer('pinned_version').notNull(),
  pinnedAt: integer('pinned_at').notNull(),
  pinnedBy: text('pinned_by').notNull(),
})

/** Issued course certificates (one per course; re-issue keeps the code). */
export const certificates = table(
  'certificates',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    /** Short human-checkable code printed on the certificate. */
    code: text('code').notNull(),
    issuedAt: text('issued_at').notNull(),
    /** What was achieved at issue time (title, hours, exam score…). */
    snapshot: text('snapshot', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    /** 'issued' or 'revoked'. Expiry is read from `expiresAt`, never stored as a state. */
    state: text('state').$type<'issued' | 'revoked'>().notNull().default('issued'),
    revokedAt: text('revoked_at'),
    /** Internal only: never part of what a code check returns (LMS-132 rule 3). */
    revokeReason: text('revoke_reason'),
    revokeNote: text('revoke_note'),
    revokedBy: text('revoked_by'),
    reissuedAt: text('reissued_at'),
    /** Fixed at issue from the course's validity period; null means it does not expire. */
    expiresAt: text('expires_at'),
    /** A name the holder chose to show; null means the check hides it. Never an identity. */
    holderName: text('holder_name'),
    /**
     * The learner this certificate is for (22.9 REL-1003). Plain text with no foreign key, the same
     * shape `enrollments.user_id` and `lesson_progress.user_id` use; `default` is the one learner of a
     * single-learner database, which is also what every row that existed before this column carries.
     */
    userId: text('user_id').notNull().default('default'),
  },
  (t) => [
    uniqueIndex('certificates_course_user_idx').on(t.courseId, t.userId),
    uniqueIndex('certificates_code_idx').on(t.code),
  ],
)

/** The optional validity period a course states for its certificate, in months (LMS-134). */
export const courseCertificateValidity = table('course_certificate_validity', {
  courseId: integer('course_id')
    .primaryKey()
    .references(() => courses.id, { onDelete: 'cascade' }),
  months: integer('months').notNull(),
  updatedAt: integer('updated_at').notNull(),
  updatedBy: text('updated_by').notNull(),
})

/** Earlier issues of a certificate: a re-issue keeps the code, a re-certification retires it. */
export const certificateHistory = table(
  'certificate_history',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    certificateId: integer('certificate_id')
      .notNull()
      .references(() => certificates.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    issuedAt: text('issued_at').notNull(),
    expiresAt: text('expires_at'),
    snapshotJson: text('snapshot_json').notNull(),
    reason: text('reason').$type<'reissued' | 'recertified'>().notNull(),
    recordedAt: integer('recorded_at').notNull(),
  },
  (t) => [
    index('certificate_history_cert_idx').on(t.certificateId, t.recordedAt),
    index('certificate_history_code_idx').on(t.code),
  ],
)

/** Concrete projects with milestones, optionally promoted from ideas. */
export const projects = table('projects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  description: text('description'),
  ideaId: integer('idea_id'), // promoted from the idea system
  trackId: integer('track_id'),
  status: text('status').notNull().default('active'), // active|done|dropped
  dueDate: text('due_date'),
  milestones: text('milestones', { mode: 'json' })
    .$type<{ label: string; done: boolean }[]>()
    .notNull()
    .default([]),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

// ─── Human systems ──────────────────────────────────────────────────────────

export const goals = table('goals', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  wish: text('wish').notNull(), // WOOP
  outcome: text('outcome'),
  obstacle: text('obstacle'),
  ifThenPlan: text('if_then_plan'), // "If <obstacle>, then I will <action>"
  // Structured implementation intention (Gollwitzer & Sheeran 2006, d = 0.65):
  ifCondition: text('if_condition'), // "If <situation/cue>" — trigger half, ≤ 200 chars
  thenAction: text('then_action'), // "then <action>" — response half, ≤ 200 chars
  status: text('status').notNull().default('active'),
  progressPct: real('progress_pct').notNull().default(0), // goal-gradient bar
  quoteId: integer('quote_id'),
  dueDate: text('due_date'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Atomic habits: Clear's cue/craving/response/reward loop + stacking anchors. */
export const habits = table('habits', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  cue: text('cue'),
  cueType: text('cue_type'), // time|location|preceding|emotional|people
  craving: text('craving'),
  response: text('response'), // the tiny version (two-minute rule)
  reward: text('reward'),
  anchor: text('anchor'), // habit stacking: "After [existing habit]"
  order: integer('order').notNull().default(0),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** One row per habit per day checked off (unique by habit+date). */
export const habitLogs = table(
  'habit_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    habitId: integer('habit_id')
      .notNull()
      .references(() => habits.id),
    date: text('date').notNull(), // YYYY-MM-DD
    note: text('note'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('habit_logs_day_idx').on(t.habitId, t.date)],
)

/**
 * Habit plan (spec 08 file 04): the schedule and settings layered on a
 * habit without touching the original columns. Schedule and target are
 * JSON text validated by the core habit rules before they are saved.
 */
export const habitPlans = table('habit_plans', {
  habitId: integer('habit_id')
    .primaryKey()
    .references(() => habits.id),
  schedule: text('schedule').notNull().default('{"type":"daily"}'),
  target: text('target'),
  pausedFrom: text('paused_from'),
  pausedTo: text('paused_to'),
  reminderMinutes: integer('reminder_minutes'),
  stackAfter: text('stack_after'),
  weekStart: integer('week_start').notNull().default(1),
  lateNight: integer('late_night', { mode: 'boolean' }).notNull().default(false),
  createdOn: text('created_on').notNull(),
  updatedAt: text('updated_at').notNull(),
})

/** Check-ins with a state; one row per habit and local day. */
export const habitEntries = table(
  'habit_entries',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    habitId: integer('habit_id')
      .notNull()
      .references(() => habits.id),
    localDate: text('local_date').notNull(), // YYYY-MM-DD, local
    state: text('state').notNull().default('done'), // done|repaired|skipped
    value: real('value'),
    source: text('source').notNull().default('app'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('habit_entries_day_idx').on(t.habitId, t.localDate)],
)

/** Commitment devices: a weekly metric threshold plus visible stakes. */
export const commitments = table('commitments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  metric: text('metric').notNull(), // reviews|focus_minutes|lessons
  threshold: integer('threshold').notNull(), // weekly target
  stakes: text('stakes'), // visible social/integrity stakes
  status: text('status').notNull().default('active'),
  startedAt: text('started_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  endsAt: text('ends_at'),
})

/** Daily journal entry: mood, small wins, gratitude, worry dump. */
export const journalEntries = table(
  'journal_entries',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    date: text('date').notNull(), // YYYY-MM-DD
    mood: integer('mood'), // 1-5 emoji scale (Daylio pattern)
    smallWins: text('small_wins'),
    gratitude: text('gratitude'),
    worryDump: text('worry_dump'), // exam-expressive-writing outlet
    aiInsight: text('ai_insight'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('journal_date_idx').on(t.date)],
)

/** Motivational quotes (seeded or user-added) with who/when/why context. */
export const quotes = table('quotes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  text: text('text').notNull(),
  author: text('author').notNull(),
  context: text('context'), // who/when/why — quotes carry history
  tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
  isUserAdded: integer('is_user_added', { mode: 'boolean' }).notNull().default(false),
  favorite: integer('favorite', { mode: 'boolean' }).notNull().default(false),
  /** BCP 47 primary language of the quote text (QTS-603). 'en' for the curated English set. */
  language: text('language').notNull().default('en'),
  /** Hidden quotes stay in the library but are skipped by the daily and random picks (QTS-603). */
  hidden: integer('hidden', { mode: 'boolean' }).notNull().default(false),
  // ==== lane B3 / spec 34 (QTS-603): keep these two columns together ====
  // A wholesale take of main's schema.ts drops this block. Re-apply it whole.
  /** Where the quote came from: a book, a talk, a person. Free text, at most 200 characters. */
  source: text('source'),
  /** How the quote is offered: the daily pick, a weekly one, or only by hand (QTS-603, migration 261). */
  rotation: text('rotation').notNull().default('daily'),
  // ==== end lane B3 / spec 34 ====
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Join table: a motivational quote pinned to a WOOP goal. */
export const goalsQuotes = table(
  'goals_quotes',
  {
    goalId: integer('goal_id').notNull(),
    quoteId: integer('quote_id').notNull(),
  },
  (t) => [uniqueIndex('goals_quotes_pair_idx').on(t.goalId, t.quoteId)],
)

/** Idea inbox: staged ideas with resurfacing cadence and decay score. */
export const ideas = table(
  'ideas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    title: text('title').notNull(),
    content: text('content').notNull().default(''),
    stage: text('stage').$type<IdeaStage>().notNull().default('seed'),
    projectId: integer('project_id'),
    tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
    resurfaceEveryDays: integer('resurface_every_days').notNull().default(14),
    lastResurfacedAt: text('last_resurfaced_at'),
    decayScore: real('decay_score').notNull().default(1.0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('ideas_stage_idx').on(t.stage)],
)

/** Directed links between ideas (related/contradicts/…, Zettelkasten). */
export const ideaLinks = table(
  'idea_links',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    fromIdeaId: integer('from_idea_id')
      .notNull()
      .references(() => ideas.id, { onDelete: 'cascade' }),
    toIdeaId: integer('to_idea_id')
      .notNull()
      .references(() => ideas.id, { onDelete: 'cascade' }),
    type: text('type').$type<IdeaLinkType>().notNull().default('related'),
    context: text('context'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('idea_links_from_idx').on(t.fromIdeaId), index('idea_links_to_idx').on(t.toIdeaId)],
)

// ─── Motivation events ──────────────────────────────────────────────────────

export const xpEvents = table(
  'xp_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    source: text('source').$type<XPSource>().notNull(),
    amount: integer('amount').notNull(),
    meta: text('meta', { mode: 'json' }).$type<Record<string, unknown>>(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('xp_created_idx').on(t.createdAt)],
)

/** Daily gamified quest list (one row per day, XP reward on completion). */
export const quests = table(
  'quests',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    date: text('date').notNull(), // YYYY-MM-DD
    items: text('items', { mode: 'json' }).$type<QuestItem[]>().notNull(),
    completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
    xpReward: integer('xp_reward').notNull().default(50),
  },
  (t) => [uniqueIndex('quests_date_idx').on(t.date)],
)

/** Single-row streak state: current/best days, freezes and the weekend amulet. */
export const streaks = table('streaks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  current: integer('current').notNull().default(0),
  best: integer('best').notNull().default(0),
  lastActiveDate: text('last_active_date'), // YYYY-MM-DD
  freezes: integer('freezes').notNull().default(2),
  weekendAmulet: integer('weekend_amulet', { mode: 'boolean' }).notNull().default(false),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

// ─── Competitive Study Leagues (lh-leagues/v1) ────────────────────────────
// Seasonal leagues: five divisions, weekly rounds, promotion/relegation.
// Round points reset at close; season totals never do. Elo lives db-side and
// moves only on decided duels.

export const leagues = table('leagues', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  /** Stable public identifier (core League.id). */
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  /**
   * 'practice' is the only mode: local & friendly play with no ranked
   * effects (Elo stays frozen). Ranked/shared competition is disabled
   * until leagues bind to the online identity + worker-verified scoring.
   */
  mode: text('mode').notNull().default('practice'),
  seasonStart: text('season_start').notNull(),
  roundLengthDays: integer('round_length_days').notNull().default(7),
  currentRound: integer('current_round').notNull().default(0),
  season: integer('season').notNull().default(1),
  seasonLengthRounds: integer('season_length_rounds').notNull().default(10),
  promotionSlots: integer('promotion_slots').notNull().default(3),
  relegationSlots: integer('relegation_slots').notNull().default(3),
  scoringJson: text('scoring', { mode: 'json' })
    .$type<{ review: number; focusMinute: number; duelWin: number; duelDraw: number }>()
    .notNull()
    .default({ review: 1, focusMinute: 1, duelWin: 25, duelDraw: 10 }),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

export const leaguePlayers = table(
  'league_players',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    leagueId: integer('league_id')
      .notNull()
      .references(() => leagues.id),
    handle: text('handle').notNull(),
    tier: text('tier').notNull().default('bronze'),
    /** League points in the current round (reset at round close). */
    points: integer('points').notNull().default(0),
    seasonPoints: integer('season_points').notNull().default(0),
    roundsWon: integer('rounds_won').notNull().default(0),
    duelsWon: integer('duels_won').notNull().default(0),
    duelsLost: integer('duels_lost').notNull().default(0),
    elo: integer('elo').notNull().default(1000),
    joinedAt: text('joined_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('league_players_league_handle_uidx').on(t.leagueId, t.handle),
    index('league_players_league_idx').on(t.leagueId),
    index('league_players_tier_idx').on(t.leagueId, t.tier),
  ],
)

/**
 * One local-activity scoring cursor per league. syncLeaguePoints credits NEW
 * review/focus events (ids above the cursor) to one handle and advances the
 * cursor, so device activity can never be credited twice. This is LOCAL
 * ACTIVITY scoring — the cursor cannot identify who performed the activity
 * on a shared device.
 */
export const leagueActivityCursors = table(
  'league_activity_cursors',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    leagueId: integer('league_id')
      .notNull()
      .references(() => leagues.id),
    revlogCursor: integer('revlog_cursor').notNull().default(0),
    focusCursor: integer('focus_cursor').notNull().default(0),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('league_activity_cursors_league_idx').on(t.leagueId)],
)

/**
 * Link between this device and ONE league on a remote league authority
 * (apps/worker LeagueRoom). INACTIVE GROUNDWORK: rows only exist when the
 * remote-leagues gate is on. `nextSeq` is the next per-league signing
 * sequence number; it only ever increases, so a crash between reserving and
 * sending leaves a harmless gap, never a reuse. Holds no key material.
 */
export const leagueRemoteLinks = table(
  'league_remote_links',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** League id on the remote authority (not the local leagues.id). */
    remoteLeagueId: text('remote_league_id').notNull(),
    serverUrl: text('server_url').notNull(),
    nextSeq: integer('next_seq').notNull().default(1),
    /** Last outcome code from the authority ("ok" or a rejection code). */
    lastStatus: text('last_status'),
    lastSyncedAt: text('last_synced_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('league_remote_links_unique_idx').on(t.serverUrl, t.remoteLeagueId)],
)

/**
 * Offline queue of unsent signed-league mutations, one JSON document per
 * link (lh-league-sync/v1, validated on read). Holds unsigned mutations
 * only: signing happens at send time, so no key or signature is stored.
 */
export const leagueRemoteQueues = table('league_remote_queues', {
  linkId: integer('link_id')
    .primaryKey()
    .references(() => leagueRemoteLinks.id, { onDelete: 'cascade' }),
  queueJson: text('queue_json').notNull(),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

export const leagueRounds = table(
  'league_rounds',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    leagueId: integer('league_id')
      .notNull()
      .references(() => leagues.id),
    round: integer('round').notNull(),
    promotionsJson: text('promotions', { mode: 'json' })
      .$type<{ handle: string; from: string; to: string }[]>()
      .notNull()
      .default([]),
    relegationsJson: text('relegations', { mode: 'json' })
      .$type<{ handle: string; from: string; to: string }[]>()
      .notNull()
      .default([]),
    winnersJson: text('winners', { mode: 'json' })
      .$type<{ tier: string; handle: string }[]>()
      .notNull()
      .default([]),
    closedAt: text('closed_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('league_rounds_league_round_uidx').on(t.leagueId, t.round)],
)

export const leagueDuels = table(
  'league_duels',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    slug: text('slug').notNull().unique(),
    leagueId: integer('league_id').references(() => leagues.id),
    playerA: text('player_a').notNull(),
    playerB: text('player_b').notNull(),
    promptsJson: text('prompts', { mode: 'json' })
      .$type<{ id: string; question: string; answers: string[] }[]>()
      .notNull(),
    answersAJson: text('answers_a', { mode: 'json' })
      .$type<{ promptId: string; answer: string; elapsedMs: number }[]>()
      .notNull()
      .default([]),
    answersBJson: text('answers_b', { mode: 'json' })
      .$type<{ promptId: string; answer: string; elapsedMs: number }[]>()
      .notNull()
      .default([]),
    status: text('status').notNull().default('open'), // 'open' | 'complete'
    winner: text('winner'), // null while open; null + complete = draw
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    completedAt: text('completed_at'),
  },
  (t) => [
    index('league_duels_league_idx').on(t.leagueId),
    index('league_duels_players_idx').on(t.playerA, t.playerB),
  ],
)

/** Append-only Elo history: two rows per decided league duel (one per side). */
export const leagueEloEvents = table(
  'league_elo_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    leagueId: integer('league_id')
      .notNull()
      .references(() => leagues.id),
    duelId: integer('duel_id')
      .notNull()
      .references(() => leagueDuels.id),
    handle: text('handle').notNull(),
    opponent: text('opponent').notNull(),
    result: text('result').$type<'win' | 'loss' | 'draw'>().notNull(),
    eloBefore: integer('elo_before').notNull(),
    eloAfter: integer('elo_after').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('league_elo_events_league_idx').on(t.leagueId),
    index('league_elo_events_handle_idx').on(t.leagueId, t.handle),
  ],
)

/** Archived seasons: one row per completed season with the final table. */
export const leagueSeasons = table(
  'league_seasons',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    leagueId: integer('league_id')
      .notNull()
      .references(() => leagues.id),
    season: integer('season').notNull(),
    champion: text('champion'),
    finalStandingsJson: text('final_standings', { mode: 'json' })
      .$type<
        {
          handle: string
          tier: string
          seasonPoints: number
          roundsWon: number
          elo: number
        }[]
      >()
      .notNull(),
    closedAt: text('closed_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('league_seasons_league_season_uidx').on(t.leagueId, t.season),
    index('league_seasons_league_idx').on(t.leagueId),
  ],
)

/** Earned league achievements (catalog in core leagues/achievements). */
export const leagueAchievements = table(
  'league_achievements',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    leagueId: integer('league_id')
      .notNull()
      .references(() => leagues.id),
    handle: text('handle').notNull(),
    achievementId: text('achievement_id').notNull(),
    earnedAt: text('earned_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('league_achievements_league_handle_achievement_uidx').on(
      t.leagueId,
      t.handle,
      t.achievementId,
    ),
    index('league_achievements_league_idx').on(t.leagueId),
  ],
)
export type LeagueAchievementRow = typeof leagueAchievements.$inferSelect

export const leagueTournaments = table(
  'league_tournaments',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    slug: text('slug').notNull().unique(),
    leagueId: integer('league_id').references(() => leagues.id),
    title: text('title').notNull(),
    seedsJson: text('seeds', { mode: 'json' }).$type<string[]>().notNull(),
    matchesJson: text('matches', { mode: 'json' })
      .$type<
        {
          round: number
          position: number
          playerA?: string
          playerB?: string
          winner?: string
          duelId?: string
        }[]
      >()
      .notNull(),
    status: text('status').notNull().default('open'), // 'open' | 'complete'
    champion: text('champion'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    completedAt: text('completed_at'),
  },
  (t) => [index('league_tournaments_league_idx').on(t.leagueId)],
)

/** Unlocked achievement badges (unique by key). */
export const achievements = table(
  'achievements',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    key: text('key').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    unlockedAt: text('unlocked_at'),
  },
  (t) => [uniqueIndex('achievements_key_idx').on(t.key)],
)

/** Puzzle-Elo ladder (chess.com pattern): one rating per skill, per-item difficulty. */
export const eloEvents = table('elo_events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  skillId: integer('skill_id'),
  ratingBefore: real('rating_before').notNull(),
  ratingAfter: real('rating_after').notNull(),
  itemDifficulty: real('item_difficulty'),
  outcome: real('outcome').notNull(), // 0-1 quality of the answer
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

// ─── Addiction helper ───────────────────────────────────────────────────────

export const focusSessions = table(
  'focus_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    startedAt: text('started_at').notNull(),
    endedAt: text('ended_at'),
    plannedMinutes: integer('planned_minutes').notNull(),
    actualMinutes: real('actual_minutes'),
    type: text('type').notNull().default('pomodoro'), // pomodoro|deep|custom
    task: text('task'),
    leaks: integer('leaks').notNull().default(0), // tab-switches away (Page Visibility)
    completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
    mood: integer('mood'),
    notes: text('notes'),
    mode: text('mode').notNull().default('standard'), // standard|max
    lockedUntil: text('locked_until'),
    allowlistId: integer('allowlist_id'),
    allowSnapshot: text('allow_snapshot', { mode: 'json' }).$type<{
      domains: string[]
      apps: string[]
    }>(),
    exitRequestedAt: text('exit_requested_at'),
    endedEarly: integer('ended_early', { mode: 'boolean' }).notNull().default(false),
    /** M2-03: lock state-machine phase (locked|cooldown|can_confirm|ended). */
    state: text('state'),
    /** M2-03: enforcement tier reached (owner|accessibility|windows-admin|windows-basic). */
    tier: text('tier'),
    /** M2-03: logged reason when the session ended early (PIN-gated exit). */
    exitReason: text('exit_reason'),
    /** M2-03: absolute hard-cap timestamp (ISO) — the session auto-unlocks past it. */
    hardCapAt: text('hard_cap_at'),
    /** LOK-905: wrong exit PIN attempts recorded on the row, so a restart cannot reset them. */
    exitPinFailures: integer('exit_pin_failures').notNull().default(0),
    /** LOK-905: ISO start of the attempt window the count belongs to. */
    exitPinWindowStart: text('exit_pin_window_start'),
  },
  (t) => [index('focus_started_idx').on(t.startedAt)],
)

/** User-defined allowlists for Max Focus sessions. */
export const focusAllowlists = table(
  'focus_allowlists',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    domains: text('domains', { mode: 'json' }).$type<string[]>().notNull(),
    apps: text('apps', { mode: 'json' }).$type<string[]>().notNull(),
    isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('focus_allowlist_name_idx').on(t.name)],
)

/** Device-local bridge credentials for the companion focus extension (stripped from sync/backup). */
export const focusBridge = table('focus_bridge', {
  id: text('id').primaryKey().default('default'),
  pairingToken: text('pairing_token').notNull(),
  extensionId: text('extension_id'),
  lastHeartbeatAt: text('last_heartbeat_at'),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Friction-gate telemetry: trigger, delay, reflection text and outcome. */
export const frictionEvents = table('friction_events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  trigger: text('trigger').$type<FrictionTrigger>().notNull(),
  delaySec: integer('delay_sec').notNull().default(10),
  reflection: text('reflection'), // "what will you do in the app?"
  proceeded: integer('proceeded', { mode: 'boolean' }).notNull().default(false),
  sessionId: integer('session_id'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** User-defined distraction apps/websites the friction gates reference. */
export const distractionApps = table(
  'distraction_apps',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    kind: text('kind').notNull().default('app'), // app|website|habit
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('distraction_name_idx').on(t.name)],
)

/** Implementation intentions: "if <condition>, then <action>" plans. */
export const ifthenPlans = table('ifthen_plans', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  condition: text('condition').notNull(), // "If it's late and I feel the urge to scroll…"
  action: text('action').notNull(), // "…then I will do 3 cards instead"
  context: text('context').notNull().default('focus'), // goal|habit|focus
  linkedId: integer('linked_id'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Named routine containers (morning/evening ritual templates). */
export const routines = table('routines', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Ordered, time-boxed steps inside a routine. */
export const routineSteps = table(
  'routine_steps',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    routineId: integer('routine_id')
      .notNull()
      .references(() => routines.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    minutes: integer('minutes').notNull().default(5),
    order: integer('order').notNull().default(0),
  },
  (t) => [index('routine_steps_routine_idx').on(t.routineId)],
)

// ─── Physiology ─────────────────────────────────────────────────────────────

export const physioLog = table(
  'physio_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    date: text('date').notNull(), // YYYY-MM-DD
    sleepHours: real('sleep_hours'),
    sleepQuality: integer('sleep_quality'), // 1-5
    exerciseMinutes: integer('exercise_minutes'),
    exerciseHoursAfterLearning: real('exercise_hours_after_learning'),
    caffeineCutoffHour: integer('caffeine_cutoff_hour'), // hour of day (0-23)
    arousal: integer('arousal'), // 1-10 self-rating (Yerkes-Dodson context)
    notes: text('notes'),
  },
  (t) => [uniqueIndex('physio_date_idx').on(t.date)],
)

// ─── AI, canvas, chat ───────────────────────────────────────────────────────

export const userSettings = table('user_settings', {
  id: text('id').primaryKey().default('default'),
  aiProvider: text('ai_provider').$type<AIProvider>().notNull().default('none'),
  aiModel: text('ai_model'),
  aiBaseUrl: text('ai_base_url'),
  aiApiKey: text('ai_api_key'),
  /** JSON object of extra HTTP headers for the 'custom-endpoint' provider, e.g. {"Authorization":"Bearer …"}. */
  aiHeaders: text('ai_headers'),
  desiredRetention: real('desired_retention').notNull().default(0.9),
  /** Optional personalized 21-parameter FSRS-6 weight vector; null uses FSRS-6 defaults. */
  fsrsWeights: text('fsrs_weights', { mode: 'json' }).$type<number[]>(),
  sessionMinutes: integer('session_minutes').notNull().default(25),
  /**
   * Study capacity per weekday (migration 353, PLN-126): seven entries, Sunday first, each a
   * wall-clock `{startMinute, endMinute}` or null for a day with no capacity.
   */
  studyHours: text('study_hours', { mode: 'json' })
    .$type<({ startMinute: number; endMinute: number } | null)[]>()
    .notNull()
    .default([
      { startMinute: 540, endMinute: 1260 },
      { startMinute: 540, endMinute: 1260 },
      { startMinute: 540, endMinute: 1260 },
      { startMinute: 540, endMinute: 1260 },
      { startMinute: 540, endMinute: 1260 },
      { startMinute: 540, endMinute: 1260 },
      { startMinute: 540, endMinute: 1260 },
    ]),
  /** Exam-prep reviews per day: a separate budget from study hours (PLN-126 rule 3). */
  reviewCeiling: integer('review_ceiling').notNull().default(30),
  theme: text('theme').notNull().default('dark'),
  /** Tactile feedback (grading, session boundaries). Sensory features must be opt-out — calm by default. */
  hapticsEnabled: integer('haptics_enabled', { mode: 'boolean' }).notNull().default(true),
  /** Single printable key shortcuts, only ever active with a selection or a list focused (PGS-305). */
  singleKeyShortcuts: integer('single_key_shortcuts', { mode: 'boolean' }).notNull().default(true),
  detoxWizard: text('detox_wizard', { mode: 'json' })
    .$type<Record<string, boolean>>()
    .notNull()
    .default({}),
  /** Learner profile from onboarding (traits + archetype + applied-knob snapshot); migration 030. */
  learnerProfile: text('learner_profile', { mode: 'json' }).$type<LearnerProfile>(),
  valuesAffirmation: text('values_affirmation'), // Cohen & Sherman onboarding exercise
  dailyLoopState: text('daily_loop_state', { mode: 'json' })
    .$type<Record<string, boolean>>()
    .notNull()
    .default({}),
  onboardingCompleted: integer('onboarding_completed', { mode: 'boolean' })
    .notNull()
    .default(false),
  /** Notification Center policy JSON (per-channel enable/OS, quiet hours, cap, DND). */
  notificationPrefs: text('notification_prefs', { mode: 'json' })
    .$type<Record<string, unknown>>()
    .notNull()
    .default({}),
  remindersEnabled: integer('reminders_enabled', { mode: 'boolean' }).notNull().default(true),
  remindersQuietStart: text('reminders_quiet_start').notNull().default('22:00'),
  remindersQuietEnd: text('reminders_quiet_end').notNull().default('08:00'),
  remindersDailyCap: integer('reminders_daily_cap').notNull().default(3),
  /** Daily review target the Today review ring fills to (spec 06/DSG-40302). */
  reviewTarget: integer('review_target').notNull().default(20),
  remindersKinds: text('reminders_kinds', { mode: 'json' })
    .$type<string[]>()
    .notNull()
    .default(['daily_review', 'streak_saver', 'break_reminder', 'curriculum_nudge']),
  sidebarCollapsedGroups: text('sidebar_collapsed_groups', { mode: 'json' }).$type<string[]>(),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Freeform spatial canvases: draggable items + edges persisted as JSON. */
export const canvases = table('canvases', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  scope: text('scope').notNull().default('free'), // free|course|idea
  scopeId: integer('scope_id'),
  items: text('items', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
  edges: text('edges', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** AI chat transcripts (tutor/feynman/council/brainwrite) with hints used. */
export const chatSessions = table('chat_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  kind: text('kind').notNull(), // tutor|feynman|council|brainwrite
  contextType: text('context_type'), // lesson|concept|idea|deck
  contextId: integer('context_id'),
  title: text('title'),
  messages: text('messages', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
  score: text('score', { mode: 'json' }).$type<Record<string, unknown>>(), // feynman grading result
  hintsUsed: integer('hints_used').notNull().default(0), // mastery signal
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

// ─── Infrastructure ─────────────────────────────────────────────────────────

/**
 * One saved study plan (M4 planner): the computed weekly template is stored so
 * it survives restarts and can be exported to calendar files. Regenerated
 * (upserted) whenever the learner rebuilds the plan; there is no history.
 */
/**
 * Web-push subscriptions (migration 020): browser push endpoints for the
 * reminder engine. One row per browser subscription; endpoints are unique.
 */
export const pushSubscriptions = table('push_subscriptions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  endpoint: text('endpoint').notNull().unique(),
  keysJson: text('keys_json', { mode: 'json' }).$type<Record<string, string>>().notNull(),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

export const studyPlans = table('study_plans', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  /** minutes of study planned per week */
  weeklyMinutes: integer('weekly_minutes').notNull(),
  /** day of week rested (0=Sun … 6=Sat); null = no rest day */
  restDay: integer('rest_day'),
  /** the full weekly template: { weeks, blocks: [{day, minutes, courseId, label}] } */
  plan: text('plan', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * Applied schema migrations (see ./migrations). Declared here so drizzle-kit
 * push keeps the table; the runner creates it with identical DDL.
 */
export const schemaMigrations = table('schema_migrations', {
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
  appliedAt: text('applied_at').notNull(),
})

/**
 * Synced deletion tombstones so non-destructive multi-device merge (`mergeBackup`)
 * does not resurrect intentionally deleted user entities.
 */
export const syncTombstones = table(
  'sync_tombstones',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    tableName: text('table_name').notNull(),
    recordKey: text('record_key').notNull(),
    deletedAt: text('deleted_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('sync_tombstones_key_idx').on(t.tableName, t.recordKey)],
)

/**
 * Device-local cloud sync configuration & credentials.
 *
 * SECURITY INVARIANT: `backupAll`, `restoreAll`, and `mergeBackup` NEVER export
 * or overwrite `sync_configs` rows — OAuth tokens, GitHub PATs, WebDAV passwords,
 * and E2EE passphrases never leave the local device.
 */
export const syncConfigs = table('sync_configs', {
  id: text('id').primaryKey().default('default'),
  provider: text('provider').notNull().default('none'), // none|dropbox|github|gdrive|webdav
  configJson: text('config_json').notNull().default('{}'),
  encryptionEnabled: integer('encryption_enabled', { mode: 'boolean' }).notNull().default(false),
  passphrase: text('passphrase'),
  lastSyncedAt: text('last_synced_at'),
  lastSyncRevision: text('last_sync_revision'),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

// ─── Derived views (append-only stats — never mutate) ──────────────────────

/**
 * Append-only log of dispatched push/desktop/tray notifications.
 * Never edit or delete rows (Rule 8: append-only tables stay append-only).
 */
export const reminderLog = table(
  'reminder_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    actionUrl: text('action_url'),
    sentAt: text('sent_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('reminder_log_sent_at_idx').on(t.sentAt)],
)

/**
 * Append-only log of user interactions / clicks on reminders.
 */
export const reminderClicks = table(
  'reminder_clicks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    reminderLogId: integer('reminder_log_id').references(() => reminderLog.id),
    kind: text('kind'),
    actionUrl: text('action_url'),
    clickedAt: text('clicked_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('reminder_clicks_clicked_at_idx').on(t.clickedAt)],
)

/**
 * Append-only ledger of EVERY notification decision (delivered AND
 * suppressed, with reason) — the Notification Center history feed. Append-only
 * per rule 8; there is no UPDATE/DELETE path anywhere.
 */
export const notificationLog = table(
  'notification_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** Channel id from `@learning-hub/core/notification-center`. */
    channel: text('channel').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull().default(''),
    actionUrl: text('action_url'),
    /** DeliveryDecision: 'deliver' | 'suppress_*' — honest, inspectable. */
    decision: text('decision').notNull(),
    /** The closed event class the row came from (spec 09 COL-090 rule 2); null on older rows. */
    eventClass: text('event_class'),
    /** What the event was about, so a dropped row can still say what it was about (COL-090 rule 3). */
    targetKind: text('target_kind'),
    targetId: text('target_id'),
    /** Why it was delivered or dropped: routeCollabEvent's reason, or a decision reason. */
    reason: text('reason'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('notification_log_created_idx').on(t.createdAt),
    index('notification_log_channel_idx').on(t.channel, t.createdAt),
  ],
)

/** Mind-map diagrams: nodes and edges with hierarchical and radial coordinates. */
export const mindmaps = table('mindmaps', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  nodesJson: text('nodes_json').notNull(),
  edgesJson: text('edges_json').notNull().default('[]'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Append-only storage for handwriting / sketch attempts during review. */
export const cardAttemptImages = table(
  'card_attempt_images',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardId: integer('card_id')
      .notNull()
      .references(() => cards.id),
    reviewId: integer('review_id'),
    imageData: text('image_data').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('card_attempt_images_card_id_idx').on(t.cardId)],
)

/** Solo boss encounters whose progress and damage derive from revlog. */
export const bossBattles = table('boss_battles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  bossKey: text('boss_key').notNull(),
  bossName: text('boss_name').notNull(),
  maxHp: integer('max_hp').notNull(),
  currentHp: integer('current_hp').notNull(),
  playerHp: integer('player_hp').notNull().default(100),
  status: text('status').notNull().default('active'), // active | victory | defeat
  startedAt: text('started_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  endedAt: text('ended_at'),
  revlogStartId: integer('revlog_start_id').notNull(),
})

/** Decentralized friend connections via public Gists. */
export const friends = table(
  'friends',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    alias: text('alias').notNull(),
    gistUrl: text('gist_url').notNull(),
    lastSyncedAt: text('last_synced_at'),
    lastDataJson: text('last_data_json'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('friends_gist_url_idx').on(t.gistUrl)],
)

// ─── Online Engagement & Cloudflare Worker (M10) ────────────────────────────

export const onlineServers = table('online_servers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  url: text('url').notNull(),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * Device-local identity (holds the private key). backupAll exports it empty and
 * restoreAll/mergeBackup ignore incoming rows, so it never leaves this device.
 */
export const onlineIdentity = table('online_identity', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  mode: text('mode').$type<'device_key' | 'magic_link' | 'offline'>().notNull().default('offline'),
  userId: text('user_id').notNull(),
  alias: text('alias').notNull().default('Learner'),
  pubKey: text('pub_key'),
  privKey: text('priv_key'),
  registeredAt: text('registered_at'),
})

export const onlinePrefs = table('online_prefs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  showOnLeaderboard: integer('show_on_leaderboard', { mode: 'boolean' }).notNull().default(true),
  allowBuddyRequests: integer('allow_buddy_requests', { mode: 'boolean' }).notNull().default(true),
  sharePresence: integer('share_presence', { mode: 'boolean' }).notNull().default(true),
  activeRoomCode: text('active_room_code'),
})

/** Append-only inbox for received nudges, invites, or system announcements. */
export const onlineInbox = table(
  'online_inbox',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind').$type<'nudge' | 'invite' | 'achievement'>().notNull(),
    senderAlias: text('sender_alias').notNull(),
    content: text('content').notNull(),
    meta: text('meta', { mode: 'json' }).$type<Record<string, unknown>>(),
    read: integer('read', { mode: 'boolean' }).notNull().default(false),
    receivedAt: text('received_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('online_inbox_received_idx').on(t.receivedAt)],
)

// ─── Audio & Voice Commute Mode (M11) ───────────────────────────────────────

export const audioSessions = table('audio_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  deckId: integer('deck_id'),
  mode: text('mode')
    .$type<'handsfree_review' | 'audio_digest'>()
    .notNull()
    .default('handsfree_review'),
  cardCount: integer('card_count').notNull().default(0),
  durationSeconds: integer('duration_seconds').notNull().default(0),
  speechEngine: text('speech_engine').notNull().default('webspeech'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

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

/** Mail held over a limit (migration 619). Kept apart from `quick_captures` so it is never counted as one. */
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
 */
export const embeddings = table(
  'embeddings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind').notNull(),
    refId: integer('ref_id').notNull(),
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
  ],
)

// ─── Adaptive Knowledge Graph & Anki Sync (M13) ──────────────────────────────

export const conceptDependencies = table(
  'concept_dependencies',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sourceConcept: text('source_concept').notNull(),
    targetConcept: text('target_concept').notNull(),
    strength: real('strength').notNull().default(1.0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('concept_dep_source_idx').on(t.sourceConcept),
    index('concept_dep_target_idx').on(t.targetConcept),
  ],
)

export const ankiSyncMappings = table(
  'anki_sync_mappings',
  {
    cardId: integer('card_id')
      .primaryKey()
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    ankiNoteId: integer('anki_note_id').notNull(),
    ankiCardId: integer('anki_card_id'),
    syncMode: text('sync_mode')
      .$type<'live_loopback' | 'apkg_export' | 'mirror_readonly'>()
      .notNull()
      .default('live_loopback'),
    lastSyncAt: text('last_sync_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('anki_mappings_note_idx').on(t.ankiNoteId)],
)

// ─── Multiplayer Guilds, 1v1 Duels & Seasonal Progression (M14) ─────────────

export const guilds = table(
  'guilds',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull().unique(),
    tag: text('tag').notNull(),
    description: text('description'),
    totalXp: integer('total_xp').notNull().default(0),
    level: integer('level').notNull().default(1),
    avatarEmoji: text('avatar_emoji').notNull().default('🛡️'),
    /** Optional member limit (SOC-1607). Null means no limit. */
    memberLimit: integer('member_limit'),
    /** When true a join by invite becomes a request that a leader or officer decides (SOC-1605). */
    joinApproval: integer('join_approval', { mode: 'boolean' }).notNull().default(false),
    /** Set when the group closes; messages stop and history stays readable for 30 days (SOC-1805). */
    closedAt: integer('closed_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('guilds_total_xp_idx').on(t.totalXp)],
)

export const guildMembers = table(
  'guild_members',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    guildId: integer('guild_id')
      .notNull()
      .references(() => guilds.id, { onDelete: 'cascade' }),
    alias: text('alias').notNull(),
    role: text('role').$type<'leader' | 'officer' | 'member'>().notNull().default('member'),
    xpContributed: integer('xp_contributed').notNull().default(0),
    joinedAt: text('joined_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('guild_members_guild_idx').on(t.guildId),
    index('guild_members_alias_idx').on(t.alias),
  ],
)

export const seasonalProgress = table(
  'seasonal_progress',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    seasonId: text('season_id').notNull().default('season-1'),
    seasonXp: integer('season_xp').notNull().default(0),
    tier: integer('tier').notNull().default(0),
    claimedRewards: text('claimed_rewards', { mode: 'json' }).$type<number[]>().default([]),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('seasonal_progress_season_idx').on(t.seasonId)],
)

export const reviewDuels = table(
  'review_duels',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    player1Alias: text('player1_alias').notNull(),
    player2Alias: text('player2_alias').notNull(),
    winnerAlias: text('winner_alias'),
    player1Score: integer('player1_score').notNull().default(0),
    player2Score: integer('player2_score').notNull().default(0),
    completedAt: text('completed_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('review_duels_completed_idx').on(t.completedAt)],
)

// ─── 3D Low-Poly World & Verified Study Coin Economy (M16) ────────────────

export const userAvatars = table(
  'user_avatars',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: text('user_id').notNull().default('default').unique(),
    characterId: text('character_id').notNull().default('char_apprentice'),
    equippedHead: text('equipped_head'),
    equippedHand: text('equipped_hand'),
    equippedCompanion: text('equipped_companion'),
    equippedSkin: text('equipped_skin').notNull().default('default'),
    unlockedCharacters: text('unlocked_characters', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default(['char_apprentice']),
    unlockedItems: text('unlocked_items', { mode: 'json' }).$type<string[]>().notNull().default([]),
    unlockedTrees: text('unlocked_trees', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default(['tree_oak', 'tree_pine']),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('user_avatars_user_idx').on(t.userId)],
)

export const forestPlots = table(
  'forest_plots',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: text('user_id').notNull().default('default'),
    treeType: text('tree_type').notNull().default('tree_oak'),
    growthStage: text('growth_stage').notNull().default('mature'),
    posX: real('pos_x').notNull().default(0),
    posY: real('pos_y').notNull().default(0),
    posZ: real('pos_z').notNull().default(0),
    focusSessionId: text('focus_session_id'),
    durationMinutes: integer('duration_minutes').notNull().default(25),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('forest_plots_user_idx').on(t.userId),
    index('forest_plots_created_idx').on(t.createdAt),
  ],
)

export const studyCoinLedger = table(
  'study_coin_ledger',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: text('user_id').notNull().default('default'),
    amount: integer('amount').notNull(),
    balanceAfter: integer('balance_after').notNull(),
    reason: text('reason').notNull(),
    referenceId: text('reference_id'),
    signature: text('signature').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('study_coin_ledger_user_idx').on(t.userId),
    index('study_coin_ledger_created_idx').on(t.createdAt),
  ],
)

/**
 * Review Arena sessions — the server-issued run identity. GET /api/arena
 * inserts one row bound to the exact queue it dealt; the settlement POST
 * references it by id, and the status machine (open → settling → settled)
 * makes reward settlement exactly-once even under retries and concurrent
 * duplicates. `gradeLog`/`settlementJson` let an identical replay return the
 * stored response while an altered log on a settled run is rejected.
 */
export const arenaSessions = table(
  'arena_sessions',
  {
    id: text('id').primaryKey(), // server-issued uuid
    userId: text('user_id').notNull().default('default'),
    deckIds: text('deck_ids', { mode: 'json' }).$type<number[]>().notNull(),
    cardIds: text('card_ids', { mode: 'json' }).$type<number[]>().notNull(),
    archetype: text('archetype').notNull().default('warden'),
    boss: integer('boss', { mode: 'boolean' }).notNull().default(false),
    /** Daily modifier the run was issued under (null: none / pre-modifier run). */
    modifier: text('modifier'),
    /** Set when this run is a weak-card drill of an earlier settled run. */
    drillOfRunId: text('drill_of_run_id'),
    status: text('status').notNull().default('open'), // 'open' | 'settling' | 'settled'
    /**
     * Fencing token: increments on every settlement claim. The settlement
     * transaction commits its status flip with WHERE settleAttempt = the
     * claimant's token, so the original claimant of a stale-then-reclaimed
     * run can never commit over the new owner.
     */
    settleAttempt: integer('settle_attempt').notNull().default(0),
    gradeLog: text('grade_log', { mode: 'json' }).$type<unknown[]>(),
    settlementJson: text('settlement_json', { mode: 'json' }).$type<Record<string, unknown>>(),
    settlingStartedAt: text('settling_started_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    settledAt: text('settled_at'),
  },
  (t) => [
    index('arena_sessions_user_idx').on(t.userId),
    index('arena_sessions_status_idx').on(t.status),
  ],
)

/**
 * Review Arena run history — one row per settled session. `referenceId` is
 * the settlement idempotency key (FNV-1a over the grade log, shared with the
 * coin ledger), so a replayed settlement can never double-record a run.
 */
export const arenaRuns = table(
  'arena_runs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: text('user_id').notNull().default('default'),
    deckIds: text('deck_ids', { mode: 'json' }).$type<number[]>().notNull(),
    result: text('result').notNull(), // 'victory' | 'defeat'
    archetype: text('archetype').notNull().default('warden'),
    boss: integer('boss', { mode: 'boolean' }).notNull().default(false),
    rounds: integer('rounds').notNull(),
    correct: integer('correct').notNull(),
    accuracy: real('accuracy').notNull(),
    bestCombo: integer('best_combo').notNull(),
    crits: integer('crits').notNull(),
    score: integer('score').notNull(),
    coins: integer('coins').notNull(),
    xp: integer('xp').notNull(),
    durationMs: integer('duration_ms').notNull().default(0),
    referenceId: text('reference_id').notNull().unique(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('arena_runs_user_idx').on(t.userId),
    index('arena_runs_created_idx').on(t.createdAt),
  ],
)

export const marketItems = table(
  'market_items',
  {
    id: text('id').primaryKey(),
    category: text('category').notNull(),
    name: text('name').notNull(),
    description: text('description').notNull(),
    priceCoins: integer('price_coins').notNull(),
    rarity: text('rarity').notNull().default('common'),
    previewProps: text('preview_props', { mode: 'json' }).$type<Record<string, unknown>>(),
    isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [index('market_items_category_idx').on(t.category)],
)

export const userWorldSettings = table('user_world_settings', {
  userId: text('user_id').primaryKey(),
  viewMode: text('view_mode').notNull().default('hybrid'),
  timerTheme: text('timer_theme').notNull().default('tree'),
  integrationMode: text('integration_mode').notNull().default('dedicated'),
  soundscape: text('soundscape').notNull().default('none'),
  lowPolyQuality: text('low_poly_quality').notNull().default('high'),
  calmSky: integer('calm_sky', { mode: 'boolean' }).notNull().default(false),
  treeTint: text('tree_tint').notNull().default(''),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * Multi-device sync registry (M19). One row per device that has synced against
 * the shared cloud target. Device identity lives client-side — a stable UUID
 * in localStorage that never travels with the DB — so rows merge cleanly:
 * each device's snapshot carries its own row, and after a merge every device
 * sees the full roster of who shares its sync target.
 */
export const syncDevices = table(
  'sync_devices',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** Stable client-generated UUID; the join key across snapshots. */
    deviceId: text('device_id').notNull(),
    /** Human label shown on other devices ("Desk PC", "Phone"). */
    name: text('name').notNull(),
    /** Client-declared platform hint ('web' | 'windows' | 'android'); advisory. */
    platform: text('platform'),
    lastPushAt: text('last_push_at'),
    lastPullAt: text('last_pull_at'),
    lastRevision: text('last_revision'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('sync_devices_device_idx').on(t.deviceId)],
)

// ─── Ultimate Cognitive Expansion (Phases 1–5) ─────────────────────────────

export const circadianAudioSessions = table(
  'circadian_audio_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sessionMode: text('session_mode').notNull(), // 'commute' | 'sleep_tmr' | 'wind_down'
    deckId: integer('deck_id').references(() => decks.id, { onDelete: 'set null' }),
    cardsReviewed: integer('cards_reviewed').notNull().default(0),
    durationSeconds: integer('duration_seconds').notNull().default(0),
    binauralMode: text('binaural_mode').$type<BinauralMode>(),
    handsFreeInputs: text('hands_free_inputs', { mode: 'json' }).$type<HandsFreeGradeEvent[]>(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('circadian_audio_sessions_mode_idx').on(t.sessionMode),
    index('circadian_audio_sessions_created_idx').on(t.createdAt),
  ],
)

export const tmrCues = table(
  'tmr_cues',
  {
    cardId: integer('card_id')
      .primaryKey()
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    earconSignature: text('earcon_signature', { mode: 'json' }).$type<TmrEarcon>().notNull(),
    timesCuedAwake: integer('times_cued_awake').notNull().default(0),
    timesCuedSleep: integer('times_cued_sleep').notNull().default(0),
    lastSleepCueAt: text('last_sleep_cue_at'),
    overnightGainScore: real('overnight_gain_score'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('tmr_cues_card_idx').on(t.cardId)],
)

export const conceptDagNodes = table(
  'concept_dag_nodes',
  {
    id: text('id').primaryKey(),
    courseId: integer('course_id').references(() => courses.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    masteryProb: real('mastery_prob').notNull().default(0.1),
    slipProb: real('slip_prob').notNull().default(0.1),
    guessProb: real('guess_prob').notNull().default(0.2),
    transitProb: real('transit_prob').notNull().default(0.15),
    lastAssessedAt: text('last_assessed_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('concept_dag_nodes_course_idx').on(t.courseId)],
)

export const conceptDagEdges = table(
  'concept_dag_edges',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    prerequisiteId: text('prerequisite_id')
      .notNull()
      .references(() => conceptDagNodes.id, { onDelete: 'cascade' }),
    dependentId: text('dependent_id')
      .notNull()
      .references(() => conceptDagNodes.id, { onDelete: 'cascade' }),
    weight: real('weight').notNull().default(1.0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('concept_dag_edges_prereq_idx').on(t.prerequisiteId),
    index('concept_dag_edges_dep_idx').on(t.dependentId),
    uniqueIndex('concept_dag_edges_pair_idx').on(t.prerequisiteId, t.dependentId),
  ],
)

export const cognitiveTelemetryEvents = table(
  'cognitive_telemetry_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardId: integer('card_id').references(() => cards.id, { onDelete: 'cascade' }),
    responseLatencyMs: integer('response_latency_ms').notNull(),
    hesitationVariance: real('hesitation_variance'),
    editChurnCount: integer('edit_churn_count').notNull().default(0),
    estimatedCli: real('estimated_cli').notNull(),
    flowZone: text('flow_zone').notNull(), // 'underload' | 'optimal_flow' | 'overload'
    interventionApplied: text('intervention_applied'), // 'none' | 'scaffold_hint' | 'worked_example' | 'format_stepdown'
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('cognitive_telemetry_card_idx').on(t.cardId),
    index('cognitive_telemetry_created_idx').on(t.createdAt),
  ],
)

export const palace3dScenes = table(
  'palace_3d_scenes',
  {
    palaceId: integer('palace_id')
      .primaryKey()
      .notNull()
      .references(() => palaces.id, { onDelete: 'cascade' }),
    environmentArchetype: text('environment_archetype').notNull().default('roman_villa'),
    cameraStartPos: text('camera_start_pos', { mode: 'json' }).$type<{
      x: number
      y: number
      z: number
      pitch: number
      yaw: number
    }>(),
    walkPath: text('walk_path', { mode: 'json' }).$type<Array<[number, number, number]>>(),
    spatialLoci: text('spatial_loci', { mode: 'json' })
      .$type<SpatialLocus[]>()
      .notNull()
      .default([]),
    audioPanningEnabled: integer('audio_panning_enabled', { mode: 'boolean' })
      .notNull()
      .default(true),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('palace_3d_scenes_palace_idx').on(t.palaceId)],
)

export const dialecticArenaDebates = table(
  'dialectic_arena_debates',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    topic: text('topic').notNull(),
    thesisAgentRole: text('thesis_agent_role').notNull(),
    antithesisAgentRole: text('antithesis_agent_role').notNull(),
    transcript: text('transcript', { mode: 'json' }).$type<DebateTurn[]>().notNull().default([]),
    learnerVerdict: text('learner_verdict'),
    learnerScore: integer('learner_score'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('dialectic_arena_debates_created_idx').on(t.createdAt)],
)

/**
 * Ambient exposure ledger: records incidental encounters of vocabulary and technical
 * terms during reading, notes, and lessons for Krashen i+1 tracking and spaced promotion.
 * Append-only table (Rule 8).
 */
export const exposureEvents = table(
  'exposure_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    token: text('token').notNull(),
    normalized: text('normalized').notNull(),
    sourceType: text('source_type')
      .$type<'reading' | 'note' | 'lesson'>()
      .notNull()
      .default('reading'),
    sourceId: integer('source_id'),
    contextSnippet: text('context_snippet'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('exposure_events_normalized_idx').on(t.normalized),
    index('exposure_events_created_idx').on(t.createdAt),
  ],
)

/**
 * Append-only ledger of completed Prototype & Exemplar categorization
 * sessions (one row per finished evaluate round-trip). A session is a
 * COMPLETED event — there is no resume and no update path: "start new" is the
 * only forward action, so the history feed stays an honest record of what the
 * learner actually did (AGENTS.md rule 8, like `revlog`/`xp_events`).
 *
 * - `trials_json`: the raw submission (typicality ratings + classifications).
 * - `metrics_json`: the engine's evaluation telemetry (TSC/CTS/MCD/CRI, model
 *   comparison, maturity band) — re-readable without re-running the fit.
 * - `accuracy`: overall classification accuracy (0-100), hoisted as a real
 *   column so day-bucket stats need no JSON parsing.
 */
export const prototypeExemplarSessions = table(
  'prototype_exemplar_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** Canonical category set id (e.g. 'proto-bird-typicality'). */
    setId: text('set_id').notNull(),
    /** Lifecycle phase — always 'complete' today; future phases extend, never mutate. */
    phase: text('phase').notNull().default('complete'),
    /** The submitted ratings/classifications, JSON-encoded. */
    trialsJson: text('trials_json').notNull().default('[]'),
    /** The evaluation telemetry (CategorizationEvaluation), JSON-encoded. */
    metricsJson: text('metrics_json').notNull().default('{}'),
    /** Overall classification accuracy 0-100 (denormalized from metrics). */
    accuracy: real('accuracy').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('prototype_exemplar_sessions_created_idx').on(t.createdAt)],
)

/** ─── SP parity: task system (S3-01 batch A; Super Productivity model) ─── */

/** SP-parity task projects (S3-05 core): backlog flag, notes, color, archive. */
export const taskProjects = table('task_projects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  notes: text('notes'),
  backlogFlag: integer('backlog_flag', { mode: 'boolean' }).notNull().default(false),
  color: text('color'),
  archivedAt: text('archived_at'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** SP-parity tags (S3-06): unique name + color; items link via task_item_tags. */
export const taskTags = table('task_tags', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  color: text('color'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** SP repeat config (S3-07): cycle d|w|m|y, interval, start/end, skip dates, re-anchor. */
export const taskRepeatCfgs = table('task_repeat_cfgs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  cycle: text('cycle').notNull(), // 'd' | 'w' | 'm' | 'y'
  interval: integer('interval').notNull().default(1),
  startDate: text('start_date'),
  endDate: text('end_date'),
  skipDates: text('skip_dates', { mode: 'json' }).$type<string[]>().notNull().default([]),
  reAnchor: text('re_anchor').notNull().default('completion'), // 'completion' | 'scheduled' | 'postponed'
  /** Optional UI title for the rule (SP generates these; user may rename). */
  title: text('title'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * SP-parity task item (S3-03): one nesting level via parent_id; per-day time
 * map; won't-do state; order = list ordinal (habits.'order' house style).
 */
export const taskItems = table('task_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  parentId: integer('parent_id'), // one nesting level (SP subtasks)
  projectId: integer('project_id'),
  title: text('title').notNull(),
  notes: text('notes'),
  priority: text('priority').notNull().default('none'), // 'none' | 'low' | 'medium' | 'high'
  estimateMs: integer('estimate_ms'),
  /** The import batch that made this task (19.8); null on every task not made by an import. */
  importBatchId: text('import_batch_id'),
  timeSpentOnDay: text('time_spent_on_day', { mode: 'json' })
    .$type<Record<string, number>>()
    .notNull()
    .default({}), // date (YYYY-MM-DD) → ms tracked that day
  due: text('due'), // YYYY-MM-DD, or full ISO when dueWithTime
  dueWithTime: integer('due_with_time', { mode: 'boolean' }).notNull().default(false),
  deadline: text('deadline'),
  isDone: integer('is_done', { mode: 'boolean' }).notNull().default(false),
  doneAt: text('done_at'),
  wonthado: integer('wonthado', { mode: 'boolean' }).notNull().default(false), // SP "won't do"
  repeatCfgId: integer('repeat_cfg_id'),
  /** S3-20: owning section header row within the list (null = unsectioned). */
  sectionId: integer('section_id'),
  order: integer('order').notNull().default(0),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** task_items ↔ task_tags many-to-many (composite PK covers item→tags). */
export const taskItemTags = table(
  'task_item_tags',
  {
    itemId: integer('item_id').notNull(),
    tagId: integer('tag_id').notNull(),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.tagId] })],
)

/** SP per-task reminders (S3-08); exact_alarm flags the Android exact-alarm path. */
export const taskReminders = table('task_reminders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  taskId: integer('task_id').notNull(),
  remindAt: text('remind_at').notNull(),
  /** S3-08: relative-reminder offset from the due moment, in ms (at_time: null). */
  offsetMs: integer('offset_ms'),
  type: text('type').notNull().default('at_time'), // 'at_time' | 'relative'
  exactAlarm: integer('exact_alarm', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** ─── SP parity: task system batch B (S3-02; time logs, sections, views) ── */

/** SP time logs (S3-10): one row per tracked session per task per day. */
export const taskTimeLogs = table('task_time_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  taskId: integer('task_id').notNull(),
  day: text('day').notNull(), // YYYY-MM-DD
  sessionMs: integer('session_ms').notNull(),
  startedAt: text('started_at'),
  source: text('source').notNull().default('manual'), // 'manual' | 'focus' | 'idle'
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** SP task list sections (S3-02): ordered groupings inside a task list. */
export const taskSections = table('task_sections', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** SP task attachments (S3-37): files, URLs and shell commands. */
export const taskAttachments = table('task_attachments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  taskId: integer('task_id').notNull(),
  type: text('type').notNull(), // 'file' | 'url' | 'command'
  value: text('value').notNull(),
  title: text('title'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** SP archive tiers (S3-11): young → old auto-archive state per archived task. */
export const taskArchiveTiers = table('task_archive_tiers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  taskId: integer('task_id').notNull().unique(),
  tier: text('tier').notNull().default('young'), // 'young' | 'old'
  archivedAt: text('archived_at').notNull(),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** SP simple counters (S3-31): free-floating habit counters (habits kept). */
export const simpleCounters = table('simple_counters', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  label: text('label').notNull(),
  color: text('color'),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Daily counter taps (S3-90 streaks read these; unique per counter+day). */
export const simpleCounterLogs = table(
  'simple_counter_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    counterId: integer('counter_id').notNull(),
    day: text('day').notNull(), // YYYY-MM-DD
    count: integer('count').notNull().default(1),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('simple_counter_logs_day_uniq').on(t.counterId, t.day)],
)

/** SP metric days (S3-30/S3-50): one row per day — metrics map + evaluation sheet. */
export const metricDays = table('metric_days', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  day: text('day').notNull().unique(), // YYYY-MM-DD
  metrics: text('metrics', { mode: 'json' }).$type<Record<string, number>>().notNull().default({}), // metric key → ms/count that day
  impact: integer('impact'), // 1–4 (evaluation sheet, S3-50)
  energy: integer('energy'), // 1–3 (evaluation sheet, S3-50)
  reflection: text('reflection'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** SP saved views / boards (S3-24/S3-44): built-ins are seeded, these are user views. */
export const taskViews = table('task_views', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  kind: text('kind').notNull().default('custom'), // 'kanban' | 'eisenhower' | 'custom'
  filter: text('filter', { mode: 'json' }).$type<Record<string, unknown>>().notNull().default({}), // rule chips
  sortBy: text('sort_by'),
  groupBy: text('group_by'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

// ─── Shared Material Channels (lh-share/v2) ─────────────────────────────────
// Local persistence for channel subscriptions: what the learner subscribed
// to, the merge state of every mirrored item, and one append-only record per
// sync attempt. Learner state lives ONLY in share_channel_items.learner_state
// and is never written by an incoming channel update (see core share-channels
// engine merge rules).

export const shareChannelManifests = table('share_channel_manifests', {
  channelId: text('channel_id').primaryKey(),
  /** JSON-encoded ChannelManifest (validated on read). */
  manifestJson: text('manifest_json').notNull(),
  /** 1 = written before publisher update notes existed, 2 = may carry them (spec 10.112). */
  manifestVersion: integer('manifest_version').notNull().default(1),
  hostedAt: text('hosted_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  /**
   * When the publisher closed the channel (spec 10.109). Kept beside the
   * manifest JSON so a listing can say "closed" without parsing every manifest.
   */
  closedAt: text('closed_at'),
  /**
   * The library deck this channel was published from, when it was published
   * from one (spec 10.109 rule 6). Deleting that deck closes its channels
   * first, so no channel outlives its deck as a zombie.
   */
  sourceDeckId: integer('source_deck_id'),
})

/**
 * Reports on a shared card (spec 10.108 RCE-001). Keyed by the upstream card's `source_key`, so a
 * report is about the publisher's card and never about the subscriber's copy. `reporter_user_id` is
 * kept for per-subscriber rate limiting and is hashed away in the publisher's queue.
 */
export const cardReports = table(
  'card_reports',
  {
    id: text('id').primaryKey(),
    channelId: text('channel_id').notNull(),
    sourceKey: text('source_key').notNull(),
    reporterUserId: text('reporter_user_id').notNull(),
    kind: text('kind').notNull(),
    note: text('note'),
    state: text('state').notNull().default('open'),
    createdAt: text('created_at').notNull(),
    resolvedAt: text('resolved_at'),
  },
  (t) => [
    index('card_reports_channel_state_idx').on(t.channelId, t.state),
    index('card_reports_source_idx').on(t.channelId, t.sourceKey),
  ],
)

/** One person's digest settings (spec 09 COL-039 rule 1); migration 477 creates the table. */
export const digestSettings = table('digest_settings', {
  userId: text('user_id').primaryKey(),
  /** hourly, daily, or null when this person gets no digest. */
  frequency: text('frequency'),
  /** The local hour a daily digest lands on. */
  localHour: integer('local_hour').notNull().default(8),
  emailEnabled: integer('email_enabled').notNull().default(0),
  /** Minutes from midnight, the quiet window a digest may not land in. */
  quietStart: integer('quiet_start'),
  quietEnd: integer('quiet_end'),
  updatedAt: integer('updated_at').notNull(),
})
export type DigestSettingsRow = typeof digestSettings.$inferSelect

export const shareChannelSubscriptions = table('share_channel_subscriptions', {
  channelId: text('channel_id').primaryKey(),
  localVersion: integer('local_version').notNull().default(0),
  subscribedAt: text('subscribed_at').notNull(),
  lastSyncAt: text('last_sync_at'),
  // Denormalized display fields from the manifest, refreshed on each sync so
  // the dashboard can render without fetching the manifest.
  title: text('title').notNull().default(''),
  authorHandle: text('author_handle').notNull().default(''),
  contentType: text('content_type').notNull().default('deck'), // 'deck' | 'course'
  visibility: text('visibility').notNull().default('link'), // 'link' | 'invite'
  /** Manifest's currentVersion as last seen; > localVersion means updates wait. */
  seenVersion: integer('seen_version').notNull().default(0),
  /** Where this channel is hosted; null means local-only (no remote sync). */
  hostBaseUrl: text('host_base_url'),
  /**
   * Bearer invite token for invite-only channels, presented on every sync.
   * Kept separate from the hashed host-side invite rows: this side must send
   * the token, the host only ever stores its hash.
   */
  inviteToken: text('invite_token'),
  /**
   * This subscription's opaque install id (spec 10.109 WDN-002). Sent to the
   * host on every fetch so it can count reach; it identifies a copy, not a
   * person, and the host never sees a handle alongside it.
   */
  subscriberId: text('subscriber_id'),
  /**
   * Set when a sync found the channel closed. The subscriber's copy stays
   * exactly as it is; this only drives the "the publisher ended this share"
   * mark, because a deck that silently stops updating reads as broken sync.
   */
  closedAt: text('closed_at'),
  /**
   * Set when the learner unsubscribed (spec 10.70 USB-001 rule 4). The row stays, with when it ended
   * and what they chose for the cards, because a hard delete would make "did I ever follow that
   * deck" unanswerable.
   */
  endedAt: text('ended_at'),
  /** 'keep' (frozen local copy) or 'remove' (the imported cards were deleted, with undo). */
  endOutcome: text('end_outcome').$type<'keep' | 'remove'>(),
  /**
   * JSON rows of the cards "remove" took, kept only for the undo window (30 seconds). Null once the
   * window closes or the removal is undone; never read after that.
   */
  removedCards: text('removed_cards'),
})

export const shareChannelItems = table(
  'share_channel_items',
  {
    channelId: text('channel_id').notNull(),
    /** Channel item id for mirrored items, or `local:<uuid>` for learner-created. */
    itemKey: text('item_key').notNull(),
    /** Channel content as last synced (the merge base); null for learner-created. */
    channelContent: text('channel_content', { mode: 'json' }).$type<Record<
      string,
      unknown
    > | null>(),
    channelRevision: integer('channel_revision'),
    /** Learner's current content; may diverge from channelContent. */
    localContent: text('local_content', { mode: 'json' })
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    /** Learner-owned state (notes, scheduling, progress) — sacred on updates. */
    learnerState: text('learner_state', { mode: 'json' })
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
  },
  (t) => [primaryKey({ columns: [t.channelId, t.itemKey] })],
)

export const shareChannelSyncRecords = table(
  'share_channel_sync_records',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    channelId: text('channel_id').notNull(),
    at: text('at').notNull(),
    fromVersion: integer('from_version').notNull(),
    toVersion: integer('to_version').notNull(),
    outcome: text('outcome').notNull(), // 'updated' | 'already-current' | 'failed'
    merge: text('merge', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    appliedVersions: text('applied_versions', { mode: 'json' }).$type<number[] | null>(),
    errorCode: text('error_code'),
    errorMessage: text('error_message'),
  },
  (t) => [index('share_channel_sync_records_channel_at_idx').on(t.channelId, t.at)],
)

/**
 * Host-side invite allowlist for invite-only channels. Only SHA-256 hashes of
 * issued tokens are stored, so a leak of this table does not yield working
 * invite links. Revoking one invite stamps `revokedAt`; the creator's secret
 * is never stored here.
 */
export const shareChannelInvites = table(
  'share_channel_invites',
  {
    channelId: text('channel_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    /** Creator-facing label, e.g. "study group A". Never a person's name. */
    label: text('label').notNull().default(''),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    revokedAt: text('revoked_at'),
  },
  (t) => [
    primaryKey({ columns: [t.channelId, t.tokenHash] }),
    index('share_channel_invites_channel_idx').on(t.channelId),
  ],
)

/** Portable channel collections (lh-share-collection/v1). */
export const channelCollections = table('channel_collections', {
  id: text('id').primaryKey(),
  /** JSON-encoded ChannelCollection (validated on read). */
  collectionJson: text('collection_json').notNull(),
  title: text('title').notNull(),
  ownerHandle: text('owner_handle').notNull(),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Subscription pull requests against locally hosted channels (lh-share/v2). */
export const channelProposals = table(
  'channel_proposals',
  {
    id: text('id').primaryKey(),
    channelId: text('channel_id').notNull(),
    authorHandle: text('author_handle').notNull(),
    title: text('title').notNull(),
    note: text('note').notNull().default(''),
    baseVersion: integer('base_version').notNull(),
    /** JSON-encoded ProposalOperation[]. */
    operationsJson: text('operations_json').notNull(),
    status: text('status').notNull().default('open'),
    acceptedVersion: integer('accepted_version'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    decidedAt: text('decided_at'),
  },
  (t) => [index('channel_proposals_channel_idx').on(t.channelId, t.status)],
)

// ─── Elaborative Interrogation (fact bank, adaptive state, attempt log) ─────

export const eiFacts = table(
  'ei_facts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    statement: text('statement').notNull(),
    keyTerms: text('key_terms', { mode: 'json' }).$type<string[]>().notNull().default([]),
    priorKnowledge: real('prior_knowledge').notNull().default(0.5),
    archivedAt: text('archived_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('ei_facts_archived_idx').on(t.archivedAt)],
)

export const eiFactStates = table('ei_fact_states', {
  factId: integer('fact_id')
    .primaryKey()
    .references(() => eiFacts.id, { onDelete: 'cascade' }),
  level: integer('level').notNull().default(1),
  attempts: integer('attempts').notNull().default(0),
  bestScore: real('best_score').notNull().default(0),
  lastScore: real('last_score').notNull().default(0),
  streak: integer('streak').notNull().default(0),
  intervalDays: real('interval_days').notNull().default(0),
  dueDay: integer('due_day').notNull().default(0),
  stylesSeen: text('styles_seen', { mode: 'json' }).$type<string[]>().notNull().default([]),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Append-only: one row per graded explanation. Never updated. */
export const eiAttempts = table(
  'ei_attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    factId: integer('fact_id')
      .notNull()
      .references(() => eiFacts.id, { onDelete: 'cascade' }),
    style: text('style').notNull(),
    answer: text('answer').notNull(),
    score: real('score').notNull(),
    band: text('band').notNull(),
    predicted: real('predicted'),
    fsrsRating: integer('fsrs_rating').notNull(),
    rubric: text('rubric', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('ei_attempts_fact_idx').on(t.factId, t.createdAt),
    index('ei_attempts_created_idx').on(t.createdAt),
  ],
)

/** Append-only history of retrieval-induced-forgetting audits (one summary row per saved audit). */
export const rifAudits = table(
  'rif_audits',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** Deck the audit was limited to, or null for every deck. Not a foreign key: history outlives decks. */
    deckId: integer('deck_id'),
    windowDays: integer('window_days').notNull(),
    scanned: integer('scanned').notNull(),
    clustered: integer('clustered').notNull(),
    atRisk: integer('at_risk').notNull(),
    watch: integer('watch').notNull(),
    meanRisk: real('mean_risk').notNull(),
    /** The riskiest cards at the time: [{ cardId, risk, band }]. */
    top: text('top', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('rif_audits_created_idx').on(t.createdAt)],
)

/** Cards the learner excluded from the guard. One row per card; restoring clears `active` instead of deleting. */
export const rifDismissals = table(
  'rif_dismissals',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardId: integer('card_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    reason: text('reason'),
    /** false after a restore. The row stays so the restore wins over an older dismissal on another device (last write wins by updated_at). */
    active: integer('active', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('rif_dismissals_card_idx').on(t.cardId)],
)

/**
 * The learner's decision about a lookalike pair of cards (confirmed as a real
 * confusion, or dismissed as harmless). card_a_id is always the smaller id.
 * Mutable and synced with last write wins by updated_at. A reset sets status
 * to 'cleared' and keeps the row, so it wins over an older decision on another device.
 */
export const interferencePairs = table(
  'interference_pairs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardAId: integer('card_a_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    cardBId: integer('card_b_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    status: text('status').$type<'confirmed' | 'dismissed' | 'cleared'>().notNull(),
    note: text('note'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('interference_pairs_ab_idx').on(t.cardAId, t.cardBId)],
)

/**
 * Discrimination drill tallies, one row per pair per UTC day (counts are added
 * to the day's row, so growth is bounded and nothing is deleted). Mutable, synced
 * with last write wins by updated_at.
 */
export const interferenceDrills = table(
  'interference_drills',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardAId: integer('card_a_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    cardBId: integer('card_b_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    /** UTC day, YYYY-MM-DD. */
    day: text('day').notNull(),
    correct: integer('correct').notNull().default(0),
    total: integer('total').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('interference_drills_ab_day_idx').on(t.cardAId, t.cardBId, t.day)],
)

/** Where and when the learner studied. Mutable (ended later), synced with last write wins by updated_at. */
export const contextSessions = table(
  'context_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    startedAt: text('started_at').notNull(),
    /** null while the session is open. */
    endedAt: text('ended_at'),
    /** Normalised place name (lower case, at most 40 chars). */
    place: text('place').notNull(),
    noise: text('noise'),
    tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('context_sessions_start_place_idx').on(t.startedAt, t.place),
    index('context_sessions_started_idx').on(t.startedAt),
  ],
)

/** Places and hours the learner must perform in (an exam hall, a work desk). Archived, never deleted, so sync stays consistent. */
export const contextGoals = table(
  'context_goals',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    label: text('label').notNull(),
    place: text('place').notNull(),
    startHour: integer('start_hour').notNull(),
    endHour: integer('end_hour').notNull(),
    noise: text('noise'),
    archivedAt: text('archived_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('context_goals_label_place_idx').on(t.label, t.place)],
)

// ─── Notes import (bundle 9, spec folder 15.6) ──────────────────────────────
//
// Three device-local tables back the import flow:
// - import_jobs stores the dry-run report a user confirms. Nothing is written
//   to the notes tables until a job with a matching input fingerprint is
//   confirmed (IPT-001).
// - import_mappings stores a named, reusable column/property mapping (IPT-003).
// - imported_objects records where every created object came from, which is
//   what makes a repeat import idempotent and a rollback exact (IPT-004).
//
// All three are in sync.ts SKIP_TABLES: they describe files on THIS device and
// a job id from one device means nothing on another.

/** Source kinds an import job can describe. */
export type ImportJobSource = 'markdown' | 'obsidian' | 'csv' | 'archive'

/** Job lifecycle: dry_run -> completed (or failed), and completed -> rolled_back. */
export type ImportJobStatus = 'dry_run' | 'completed' | 'failed' | 'rolled_back'

/**
 * One import job. `report` is the dry-run report exactly as the core builder
 * produced it; `counts` mirrors its headline numbers so a list view does not
 * have to parse the whole report.
 */
export const importJobs = table(
  'import_jobs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    source: text('source').$type<ImportJobSource>().notNull(),
    status: text('status').$type<ImportJobStatus>().notNull().default('dry_run'),
    /** Fingerprint of the exact input the report describes (IPT-001 rule 6). */
    fingerprint: text('fingerprint').notNull(),
    /** File or folder name the user picked, for the job list. */
    fileName: text('file_name'),
    report: text('report', { mode: 'json' }).$type<Record<string, unknown>>(),
    mapping: text('mapping', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    /**
     * The parsed pages/records the dry run described, stored so the confirm
     * step never re-uploads the input and cannot drift from the report. The
     * fingerprint still guards against a different input being confirmed.
     */
    payload: text('payload', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    counts: text('counts', { mode: 'json' }).$type<Record<string, number>>(),
    requestedBy: text('requested_by').notNull().default('local'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    confirmedAt: text('confirmed_at'),
    completedAt: text('completed_at'),
    rolledBackAt: text('rolled_back_at'),
    failedReason: text('failed_reason'),
  },
  (t) => [index('import_jobs_status_idx').on(t.status)],
)

/** A named mapping, reusable for the same source shape (IPT-003 rule 5). */
export const importMappings = table(
  'import_mappings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    sourceKind: text('source_kind').$type<ImportJobSource>().notNull(),
    /** Lower-cased column names joined by "|", so a changed header is detected. */
    sourceShape: text('source_shape').notNull(),
    mapping: text('mapping', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('import_mappings_name_idx').on(t.name)],
)

/**
 * Provenance for every object an import created. A repeat import matches on
 * (source_kind, source_key) and a rollback deletes exactly the rows a job
 * created, refusing any row edited afterwards (IPT-004 rules 1 and 7).
 */
export const importedObjects = table(
  'imported_objects',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    jobId: integer('job_id').notNull(),
    /** "note" today; a card or database row later uses the same table. */
    objectType: text('object_type').notNull(),
    /** The created row's id in its own table. */
    objectId: integer('object_id').notNull(),
    sourceKind: text('source_kind').notNull(),
    /** Path inside the imported folder, lower-cased. ASCII, never user prose. */
    sourceKey: text('source_key').notNull(),
    importedAt: text('imported_at').notNull(),
  },
  (t) => [
    index('imported_objects_job_idx').on(t.jobId),
    index('imported_objects_source_idx').on(t.sourceKind, t.sourceKey),
  ],
)

/**
 * User-created design systems (bundle 4, token and theme half).
 *
 * One row per `lhdesign` document. The shipped palettes are NOT rows: they live
 * in `@learning-hub/core/design-systems` as generated documents and can never be
 * edited, so a row whose `design_id` collides with a built-in is refused at the
 * repository boundary. The whole document is stored as JSON in `doc` (the source
 * of truth) and the few columns beside it are denormalised for listing and sync
 * keys, so a list screen never parses 200 documents.
 *
 * Archiving, never deleting: a deleted design would come back on the next
 * multi-device merge, because sync has no tombstone for it. `archived_at` hides
 * it everywhere the user looks while keeping the row stable.
 */
export const designs = table(
  'designs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The document's own slug (`lhdesign.id`), stable across devices. */
    designId: text('design_id').notNull(),
    name: text('name').notNull(),
    author: text('author').notNull().default(''),
    license: text('license').notNull().default('all-rights'),
    /** The full `lhdesign` v1 document, validated before it is written. */
    doc: text('doc', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    /** 1 on the one design currently applied; at most one row may hold it. */
    isActive: integer('is_active').notNull().default(0),
    archivedAt: text('archived_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('designs_design_id_idx').on(t.designId),
    index('designs_updated_idx').on(t.updatedAt),
  ],
)

/**
 * Note tag index (notes bundle C). One row per tag on one page: the tag in its normalized form
 * (`project/alpha`), the spelling the author used, how many times it is used on the page and where
 * it came from (`inline` text, the `tags` property, or both). It is derived data: the page body and
 * `properties.tags` stay the truth, and `rebuildPageTags` can recreate every row. Device-local like
 * the page tables it indexes (sync skip list and the outbound cloud strip list).
 */
export const noteTagIndex = table(
  'note_tag_index',
  {
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    workspaceId: text('workspace_id').notNull(),
    tag: text('tag').notNull(),
    label: text('label').notNull(),
    uses: integer('uses').notNull().default(1),
    source: text('source').$type<'inline' | 'property' | 'both'>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.pageId, t.tag] }),
    index('note_tag_index_workspace_tag_idx').on(t.workspaceId, t.tag),
  ],
)
/** Cross domain synthesis dismissals (spec 05 KNW-207 rule 4): one row per pair per workspace. */
export const synthesisDismissals = table(
  'synthesis_dismissals',
  {
    workspaceId: text('workspace_id').notNull(),
    fromPageId: text('from_page_id').notNull(),
    toPageId: text('to_page_id').notNull(),
    dismissedAt: integer('dismissed_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.fromPageId, t.toPageId] })],
)
/**
 * Declared property types of a workspace (notes bundle C): `status` is text, `rating` is a number.
 * The value itself stays in `workspace_pages.properties`; this only says how the panel edits it and
 * how the search compares it. `name_key` is the case-folded name, so `Status` and `status` are one
 * property. Device-local.
 */
export const notePropertyDefs = table(
  'note_property_defs',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    nameKey: text('name_key').notNull(),
    name: text('name').notNull(),
    type: text('type')
      .$type<'text' | 'number' | 'checkbox' | 'date' | 'datetime' | 'list' | 'tags' | 'link'>()
      .notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.nameKey] })],
)
/**
 * Per workspace settings of the note system (notes bundle C): the weekday a week starts on for
 * weekly notes, and when the tag index was last built in full (null until the first full build, so
 * pages that existed before the index get indexed once). Device-local.
 */
export const noteSystemSettings = table('note_system_settings', {
  workspaceId: text('workspace_id')
    .primaryKey()
    .references(() => pageWorkspaces.id),
  weekStart: text('week_start')
    .$type<'monday' | 'sunday' | 'saturday'>()
    .notNull()
    .default('monday'),
  tagsIndexedAt: integer('tags_indexed_at'),
  updatedAt: integer('updated_at').notNull(),
  // The workspace's new page rules (spec 04 PGS-122, migration 161). Null means the core default.
  defaultParentId: text('default_parent_id'),
  titleTemplate: text('title_template'),
  defaultTemplateId: text('default_template_id'),
  autofocusTitle: integer('autofocus_title', { mode: 'boolean' }),
  autoCards: integer('auto_cards', { mode: 'boolean' }),
  // Page history retention (spec 12 HIS-022, migration 307). Null means the core default; 0 days means forever.
  historyRetentionDays: integer('history_retention_days'),
  historyMaxVersions: integer('history_max_versions'),
  // Size cap on one page's history (VRS-007, migration 689). Null means the core default (5 MB).
  historyCapBytes: integer('history_cap_bytes'),
})
// ─── Ambient focus (bundle 5) ───────────────────────────────────────────────

/**
 * Saved ambient scenes (AMB-001.2). The whole scene document (background,
 * overlays, mixer, timer, layout and theme refs - core `Scene`, schema v1)
 * is stored as one JSON document; id and name are lifted into columns for
 * listing and sync. Soft-deleted (`deletedAt`) so tombstones sync.
 */
export const scenes = table(
  'scenes',
  {
    /** Scene id from the document (nanoid/ulid), stable across devices. */
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    /** Full scene document, validated by `validateScene` in core (64 KB cap). */
    document: text('document', { mode: 'json' }).$type<Scene>().notNull(),
    /** Built-in scenes ship with the app and cannot be deleted, only hidden. */
    builtIn: integer('built_in', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
    /** Catalog position (AMB-1206 rule 3); ties break by id. */
    sortOrder: integer('sort_order').notNull().default(0),
    /** Last time the user opened this scene, for the picker's recent row. */
    lastUsedAt: text('last_used_at'),
  },
  (t) => [index('scenes_updated_idx').on(t.updatedAt), index('scenes_sort_idx').on(t.sortOrder)],
)
// ─── Plans and usage (bundle 9 slice 9e, spec 15.2/15.3) ────────────────────
// Device-local by design (sync.ts SKIP_TABLES): entitlement and meter state is
// per-workspace hosted state mirrored locally; merging it from another device
// would double-count usage and could resurrect an expired grant.

/** The workspace's current plan inputs and the time they were resolved (ENT-002). */
export const workspaceEntitlements = table(
  'workspace_entitlements',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The local app has one workspace; the column exists so hosted rows join later. */
    workspaceId: text('workspace_id').notNull().default('local'),
    planId: text('plan_id').notNull().default('free'),
    /** EntitlementGrant[] (reason, author, expiry each). */
    grants: text('grants', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    /** EntitlementRestriction[] (reason, author each). */
    restrictions: text('restrictions', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    /** ISO time the inputs were last resolved against. */
    resolvedAt: text('resolved_at').notNull(),
    /** Where the inputs came from: 'billing', 'cache', 'fallback-free', 'local-default'. */
    source: text('source').notNull().default('local-default'),
    /** True once any trial was granted; a second trial is refused by default (ENT-005 rule 4). */
    hadTrial: integer('had_trial', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('workspace_entitlements_workspace_idx').on(t.workspaceId)],
)

/**
 * One row per (workspace, meter, window, member). The window end is stored so
 * a later config change cannot move an existing window (USE-002 rule 8).
 * memberId '' is the workspace-level row.
 */
export const usageMeters = table(
  'usage_meters',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    limitKey: text('limit_key').notNull(),
    windowStart: text('window_start').notNull(),
    /** Null for a level meter (storage, seats): no reset (USE-002 rule 7). */
    windowEnd: text('window_end'),
    memberId: text('member_id').notNull().default(''),
    value: integer('value').notNull().default(0),
    unit: text('unit').notNull(),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('usage_meters_key_window_member_idx').on(
      t.workspaceId,
      t.limitKey,
      t.windowStart,
      t.memberId,
    ),
  ],
)

/** Every correction, never a bare update (USE-005 rule 1). */
export const usageCorrections = table(
  'usage_corrections',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    limitKey: text('limit_key').notNull(),
    windowStart: text('window_start'),
    oldValue: integer('old_value').notNull(),
    newValue: integer('new_value').notNull(),
    reason: text('reason').notNull(),
    author: text('author').notNull(),
    /** 'support' or 'repair-job' (USE-005 rule 2). */
    source: text('source').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('usage_corrections_key_idx').on(t.workspaceId, t.limitKey)],
)

/** Audit row for every change to the limit table's values (ENT-001 rule 9). */
export const limitChanges = table(
  'limit_changes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    tableVersion: integer('table_version').notNull(),
    limitKey: text('limit_key').notNull(),
    field: text('field').notNull(),
    oldValue: text('old_value').notNull(),
    newValue: text('new_value').notNull(),
    reason: text('reason').notNull(),
    author: text('author').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('limit_changes_key_idx').on(t.limitKey)],
)

/** Point-in-time seat counts with the breakdown behind them (ENT-004 rule 8). */
export const seatCountSnapshots = table(
  'seat_count_snapshots',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    count: integer('count').notNull(),
    breakdown: text('breakdown', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    takenAt: text('taken_at').notNull(),
  },
  (t) => [index('seat_count_snapshots_workspace_idx').on(t.workspaceId, t.takenAt)],
)

/**
 * Versioned limit values (LIM-001, spec 15.10): a change is a row with an
 * effective date, never an edit. `effectiveTo` is derived from the next row
 * by the core, not stored. The audit of who/why stays in `limit_changes`.
 */
export const limitVersions = table(
  'limit_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    limitKey: text('limit_key').notNull(),
    /** Serialized limit value ('unlimited' sentinel-safe, ENT-001 rule 7). */
    value: text('value').notNull(),
    unit: text('unit').notNull(),
    effectiveFrom: text('effective_from').notNull(),
    note: text('note').notNull(),
    author: text('author').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('limit_versions_key_from_idx').on(t.limitKey, t.effectiveFrom)],
)

/** Fired limit-approaching thresholds, once each per cycle (LMT-001 rule 1). */
export const limitWarnings = table(
  'limit_warnings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    limitKey: text('limit_key').notNull(),
    /** The share of the limit that fired (0 < share <= 1). */
    share: real('share').notNull(),
    /** Billing-cycle window start the fire belongs to. */
    cycle: text('cycle').notNull(),
    /** The USE-001 count at firing time (LMT-001 rule 2). */
    usage: integer('usage').notNull(),
    limitValue: integer('limit_value').notNull(),
    firedAt: text('fired_at').notNull(),
  },
  (t) => [uniqueIndex('limit_warnings_unique_idx').on(t.workspaceId, t.limitKey, t.share, t.cycle)],
)

/** Banner dismissals, per member per threshold per cycle (LMT-002 rule 3). */
export const warningDismissals = table(
  'warning_dismissals',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    memberId: text('member_id').notNull().default('local'),
    limitKey: text('limit_key').notNull(),
    share: real('share').notNull(),
    cycle: text('cycle').notNull(),
    dismissedAt: text('dismissed_at').notNull(),
  },
  (t) => [
    uniqueIndex('warning_dismissals_unique_idx').on(
      t.workspaceId,
      t.memberId,
      t.limitKey,
      t.share,
      t.cycle,
    ),
  ],
)

/**
 * Limit-change notice sends (LIM-003): one row per workspace per send, plus
 * a row with `workspaceId` '' when a change affected nobody, so the absence
 * of a notice has an answer later (rule 4).
 */
export const noticeSends = table(
  'notice_sends',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** '' records "this change affected nobody" (LIM-003 rule 4). */
    workspaceId: text('workspace_id').notNull(),
    changeKey: text('change_key').notNull(),
    limitKey: text('limit_key').notNull(),
    oldValue: text('old_value').notNull(),
    newValue: text('new_value').notNull(),
    effectiveDate: text('effective_date').notNull(),
    /** 'scheduled' or 'date-changed' (LIM-003 rule 5). */
    cause: text('cause').notNull(),
    sentAt: text('sent_at').notNull(),
  },
  (t) => [index('notice_sends_change_idx').on(t.changeKey, t.workspaceId)],
)

/** Notice dismissal, remembered per admin (LIM-003 rule 2). */
export const noticeDismissals = table(
  'notice_dismissals',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    adminId: text('admin_id').notNull().default('local'),
    changeKey: text('change_key').notNull(),
    dismissedAt: text('dismissed_at').notNull(),
  },
  (t) => [uniqueIndex('notice_dismissals_unique_idx').on(t.workspaceId, t.adminId, t.changeKey)],
)

/** Over-limit enter/clear events; the state itself is computed (DGL-001 Data). */
export const overLimitEvents = table(
  'over_limit_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    /** 'entered' or 'cleared' (DGL-001 API section, DGL-003 rule 5). */
    kind: text('kind').notNull(),
    /** JSON map of limit key to usage at the event (DGL-003 rule 5). */
    usageJson: text('usage_json').notNull(),
    at: text('at').notNull(),
  },
  (t) => [index('over_limit_events_workspace_idx').on(t.workspaceId, t.at)],
)

// Bundle 2b: additive local pages. Legacy notes remain authoritative and unchanged.
export const pageWorkspaces = table('page_workspaces', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  /** The one region this workspace's content lives in (PRM-220). Fixed at creation. */
  region: text('region').notNull().default('us'),
  icon: text('icon'),
  createdAt: integer('created_at').notNull(),
  deletedAt: integer('deleted_at'),
  /**
   * Whether a shared page link in this workspace may open a guest session for a reader with no seat
   * (PRO-002). It lives here because the pages and their public links live here: the admin
   * `workspace_settings` table is keyed by the admin workspace, and a page workspace is not one.
   * On by default, so existing links keep working; an owner turns it off.
   */
  guestSessionsEnabled: integer('guest_sessions_enabled', { mode: 'boolean' })
    .notNull()
    .default(true),
})
export const workspacePages = table(
  'workspace_pages',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    parentId: text('parent_id'),
    kind: text('kind').$type<'doc' | 'database' | 'row' | 'layout' | 'template'>().notNull(),
    title: text('title').notNull(),
    icon: text('icon'),
    cover: text('cover', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    properties: text('properties', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    position: text('position').notNull(),
    locked: integer('locked', { mode: 'boolean' }).notNull().default(false),
    /** Chosen page width in px, 480 to 1200 (DSG-13500). Null means the default width. */
    width: integer('width'),
    /** The page's own footer line, at most 140 characters; null when none (DSG-14600). */
    footer: text('footer'),
    /** The day under the header line, YYYY-MM-DD; null when none (DSG-14201). */
    headerDate: text('header_date'),
    /**
     * An owner has marked this page no-copy (spec 09 COL-431 rule 4). Whole-page copy is blocked;
     * copying a search snippet of it stays allowed, because a snippet is what the search already
     * showed the reader.
     */
    noCopy: integer('no_copy', { mode: 'boolean' }).notNull().default(false),
    /**
     * PRM-103: the principal a page belongs to, so a member removal has somewhere
     * to move it. Null means the page belongs to the workspace, not to a person.
     */
    ownerPrincipalId: text('owner_principal_id'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    deletedAt: integer('deleted_at'),
    deletedRootId: text('deleted_root_id'),
  },
  (t) => [index('workspace_pages_tree_idx').on(t.workspaceId, t.parentId, t.position)],
)
/**
 * Share links (spec 11 PRM-010, PRM-100). The token itself is never stored: only its
 * sha256, so the table cannot be read back into a working address. `last_used_at` is
 * sampled by the reader route, not written on every request.
 */
export const shareLinks = table(
  'share_links',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    role: text('role').$type<'viewer' | 'commenter'>().notNull(),
    expiresAt: integer('expires_at'),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
    revokedAt: integer('revoked_at'),
    lastUsedAt: integer('last_used_at'),
  },
  (t) => [
    uniqueIndex('share_links_token_idx').on(t.tokenHash),
    index('share_links_page_idx').on(t.pageId),
  ],
)

export const workspacePageBodies = table('workspace_page_bodies', {
  pageId: text('page_id')
    .primaryKey()
    .references(() => workspacePages.id),
  blocks: text('blocks', { mode: 'json' }).$type<unknown[]>().notNull(),
  /** Immutable imported content, retained even if block conversion is imperfect. */
  legacyContent: text('legacy_content'),
  updatedAt: integer('updated_at').notNull(),
  /**
   * Set when `blocks` has been copied into `workspace_blocks`. Null means the JSON array is the
   * only copy. Every writer of `blocks` clears it and deletes the page's rows in the same transaction.
   */
  blocksMigratedAt: integer('blocks_migrated_at'),
  /**
   * The workspace vault epoch this row's content was written under (migration 622, ENC-294). A
   * trigger stamps it from the epoch in force on every insert and every rewrite, so every writer
   * produces it. 1 means the row predates the column, and the true epoch was never recorded.
   */
  vaultEpoch: integer('vault_epoch').notNull().default(1),
})
/**
 * One row per block (bundle 1b, BLK-001.1). Device-local like the other page tables: it is listed in
 * the sync skip list and the outbound cloud strip list. The primary key is (page_id, id) and not id
 * alone because a copied page body can carry the same block ids as its source.
 */
export const workspaceBlocks = table(
  'workspace_blocks',
  {
    id: text('id').notNull(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    parentId: text('parent_id'),
    type: text('type').notNull(),
    props: text('props', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    text: text('text', { mode: 'json' }).$type<unknown[]>().notNull(),
    position: text('position').notNull(),
    /** The block's text direction (spec 09 COL-1210); null reads as auto. */
    dir: text('dir').$type<'auto' | 'ltr' | 'rtl' | null>(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    deletedAt: integer('deleted_at'),
    /**
     * The workspace vault epoch this row's content was written under (migration 622, ENC-294). A
     * trigger stamps it from the epoch in force on every insert and every rewrite, so every writer
     * produces it. 1 means the row predates the column, and the true epoch was never recorded.
     */
    vaultEpoch: integer('vault_epoch').notNull().default(1),
  },
  (t) => [
    primaryKey({ columns: [t.pageId, t.id] }),
    index('workspace_blocks_page_parent_pos_idx').on(t.pageId, t.parentId, t.position),
    index('workspace_blocks_page_deleted_idx').on(t.pageId, t.deletedAt),
  ],
)
/**
 * Page history (bundle 6a). One row per stored version of a page body: a full snapshot at version 1
 * and every 50th version, deltas by block id between them. Device-local like the other page tables:
 * it is listed in the sync skip list and the outbound cloud strip list. `content_hash` ignores
 * createdAt and updatedAt; `checksum` covers the stored bytes.
 */
export const pageSnapshots = table(
  'page_snapshots',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    version: integer('version').notNull(),
    parentVersion: integer('parent_version'),
    kind: text('kind').$type<'full' | 'delta'>().notNull(),
    blocksJson: text('blocks_json').notNull(),
    removedIdsJson: text('removed_ids_json').notNull().default('[]'),
    propsJson: text('props_json').notNull(),
    contentHash: text('content_hash').notNull(),
    checksum: text('checksum').notNull(),
    bytes: integer('bytes').notNull(),
    authorId: text('author_id').notNull().default('local'),
    reason: text('reason').$type<'save' | 'restore' | 'baseline'>().notNull(),
    schemaVersion: integer('schema_version').notNull().default(1),
    pinned: integer('pinned').notNull().default(0),
    name: text('name'),
    createdAt: integer('created_at').notNull(),
    /**
     * The change digest this version stores (spec 04.39 PGS-505, migration 661): what it added,
     * removed, edited and changed in properties, counted once when the version was written. Null on
     * a version written before the column, so a reader treats those numbers as a floor.
     */
    changeCountsJson: text('change_counts_json'),
  },
  (t) => [
    uniqueIndex('page_snapshots_page_version_idx').on(t.pageId, t.version),
    index('page_snapshots_page_created_idx').on(t.pageId, t.createdAt),
  ],
)
/**
 * One row per person and page whose "since you last viewed" banner they dismissed (migration 661).
 * The dismissal is per person, never per page, and it only lasts until the next change: the banner
 * compares the newest change time with `dismissed_at` rather than storing a flag.
 */
export const pageChangeDismissals = table(
  'page_change_dismissals',
  {
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    principalId: text('principal_id').notNull(),
    dismissedAt: integer('dismissed_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.pageId, t.principalId] })],
)
/** One row per restore from page history: which version was written back and what it replaced. */
export const historyRestores = table('history_restores', {
  id: text('id').primaryKey(),
  pageId: text('page_id').notNull(),
  fromVersion: integer('from_version').notNull(),
  toVersion: integer('to_version').notNull(),
  scopeJson: text('scope_json').notNull(),
  actorId: text('actor_id').notNull().default('local'),
  createdAt: integer('created_at').notNull(),
})
/** One row per history purge sweep (migration 307): what went and how many bytes it freed. */
export const historyPurges = table('history_purges', {
  id: text('id').primaryKey(),
  workspaceId: text('workspace_id').notNull(),
  pageId: text('page_id'),
  removedCount: integer('removed_count').notNull(),
  bytesFreed: integer('bytes_freed').notNull(),
  cause: text('cause').$type<'sweep' | 'settings'>().notNull(),
  createdAt: integer('created_at').notNull(),
})
export const workspacePageAliases = table(
  'workspace_page_aliases',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    alias: text('alias').notNull(),
    /**
     * The alias under the resolver's own rule (KNW-282, migration 711): case, spacing, Arabic letter
     * variants and diacritics collapse, so a clash is decided on what a typed link will match.
     * Null only on a row written by a path that has not filled it yet.
     */
    normalized: text('normalized'),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    legacyNoteId: integer('legacy_note_id'),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.alias] }),
    uniqueIndex('workspace_page_legacy_note_idx').on(t.legacyNoteId),
    index('workspace_page_aliases_page_idx').on(t.workspaceId, t.pageId),
    index('workspace_page_aliases_normalized_idx').on(t.workspaceId, t.normalized),
  ],
)
export const workspacePageLinks = table(
  'workspace_page_links',
  {
    sourcePageId: text('source_page_id')
      .notNull()
      .references(() => workspacePages.id),
    sourceBlockId: text('source_block_id').notNull(),
    occurrence: integer('occurrence').notNull(),
    targetPageId: text('target_page_id'),
    targetBlockId: text('target_block_id'),
    kind: text('kind').$type<'page' | 'block'>().notNull(),
    rawTarget: text('raw_target').notNull(),
    targetHeading: text('target_heading'),
    isEmbed: integer('is_embed', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.sourceBlockId, t.occurrence] }),
    index('workspace_page_links_target_idx').on(t.targetPageId),
  ],
)
// ─── Ambient focus (bundle 5) ───────────────────────────────────────────────

/**
 * Focus session records (AMB-900): the complete, privacy-safe field set
 * (rule 5: no window titles, app names, paths or keystrokes columns).
 * Named `focus_session_records` because the older `focus_sessions` table
 * belongs to the addiction-helper focus lock, a different concept.
 * `localDate` freezes the local calendar date (AMB-902 rule 6); seconds
 * throughout, rounding is display-only (AMB-907 rule 5); `taskLabel`
 * keeps the task title at record time so deleting the task keeps history
 * (rule 7); `correctedAt` marks edits outside the 7-day window (rule 4).
 * Deletes are soft tombstones so the next sync propagates them.
 */
export const focusSessionRecords = table(
  'focus_session_records',
  {
    id: text('id').primaryKey(),
    startedAt: text('started_at').notNull(),
    endedAt: text('ended_at').notNull(),
    localDate: text('local_date').notNull(),
    plannedMinutes: integer('planned_minutes').notNull(),
    focusedSeconds: integer('focused_seconds').notNull(),
    breaks: integer('breaks').notNull().default(0),
    taskId: text('task_id'),
    taskLabel: text('task_label'),
    courseId: text('course_id'),
    rating: integer('rating'),
    roomId: text('room_id'),
    noteId: text('note_id'),
    correctedAt: text('corrected_at'),
    /** Interruption facts (AMB-2905): null = none recorded. Seconds, no types. */
    interruptionCount: integer('interruption_count'),
    totalAwaySeconds: integer('total_away_seconds'),
    longestAwaySeconds: integer('longest_away_seconds'),
    /** Restored after a close or crash (AMB-2900 rule 7). */
    restored: integer('restored', { mode: 'boolean' }).notNull().default(false),
    /** Automatic pause was off, so interruptions were not tracked (AMB-2906). */
    interruptionsUntracked: integer('interruptions_untracked', { mode: 'boolean' })
      .notNull()
      .default(false),
    /** Break time past the 40 percent cap, in seconds (AMB-2504 rule 4). Null = inside the cap. */
    awaySeconds: integer('away_seconds'),
    /** Scene by name (AMB-4000 rule 5) and the ended-early flag (rule 1). */
    sceneName: text('scene_name'),
    /** Habit the session was started from, by id (spec 08 file 33). */
    habitId: integer('habit_id'),
    endedEarly: integer('ended_early', { mode: 'boolean' }).notNull().default(false),
    /** The planned block the session was started from (F13). No foreign key: blocks are replaced by day. */
    blockId: text('block_id'),
    deletedAt: text('deleted_at'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    index('focus_session_records_block_idx').on(t.blockId),
    index('focus_session_records_local_date_idx').on(t.localDate),
    index('focus_session_records_scene_idx').on(t.sceneName),
    index('focus_session_records_habit_idx').on(t.habitId),
    index('focus_session_records_task_idx').on(t.taskId),
  ],
)
export type FocusSessionRecordRow = typeof focusSessionRecords.$inferSelect

/**
 * Session notes and reflections (bundle 5 slice 5k, AMB-2600..2603).
 * `sessionId` is null for notes of a discarded session (kept unattached).
 * Deletes are tombstones so the 10 second undo is an update. Plain text
 * only, never analysed (AMB-2606): there is no derived column.
 */
export const focusSessionNotes = table(
  'focus_session_notes',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id'),
    kind: text('kind').notNull().default('note'),
    body: text('body').notNull(),
    offsetSeconds: integer('offset_seconds').notNull().default(0),
    inBreak: integer('in_break', { mode: 'boolean' }).notNull().default(false),
    subjectKind: text('subject_kind'),
    subjectId: text('subject_id'),
    subjectLabel: text('subject_label'),
    createdAt: text('created_at').notNull(),
    editedAt: text('edited_at'),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    index('focus_session_notes_session_idx').on(t.sessionId),
    index('focus_session_notes_created_idx').on(t.createdAt),
  ],
)
export type FocusSessionNoteRow = typeof focusSessionNotes.$inferSelect

// Bundle 3b: local-only database collections and typed cell storage.
export const databases = table('databases', {
  id: text('id').primaryKey(),
  workspaceId: text('workspace_id')
    .notNull()
    .references(() => pageWorkspaces.id),
  pageId: text('page_id')
    .notNull()
    .unique()
    .references(() => workspacePages.id),
  defaultViewId: text('default_view_id').notNull(),
  /** `open`, `structure` or `full`; the rules are core/databases/structure-lock (DBS-090). */
  lockLevel: text('lock_level')
    .$type<import('@learning-hub/core/databases/structure-lock').DatabaseLockLevel>()
    .notNull()
    .default('open'),
})
export const databaseProperties = table(
  'db_properties',
  {
    id: text('id').primaryKey(),
    databaseId: text('database_id')
      .notNull()
      .references(() => databases.id),
    name: text('name').notNull(),
    type: text('type').$type<import('@learning-hub/core/databases/index').PropertyType>().notNull(),
    config: text('config', { mode: 'json' })
      .$type<import('@learning-hub/core/databases/index').PropertyConfig>()
      .notNull(),
    position: text('position').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (t) => [index('db_properties_collection_idx').on(t.databaseId, t.position)],
)
export const databaseRows = table(
  'db_rows',
  {
    id: text('id').primaryKey(),
    databaseId: text('database_id')
      .notNull()
      .references(() => databases.id),
    pageId: text('page_id')
      .notNull()
      .unique()
      .references(() => workspacePages.id),
    position: text('position').notNull(),
  },
  (t) => [index('db_rows_collection_idx').on(t.databaseId, t.position)],
)
export const databaseValues = table(
  'db_values',
  {
    rowId: text('row_id')
      .notNull()
      .references(() => databaseRows.id),
    propertyId: text('property_id')
      .notNull()
      .references(() => databaseProperties.id),
    value: text('value', { mode: 'json' })
      .$type<import('@learning-hub/core/databases/index').CellValue>()
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.rowId, t.propertyId] })],
)
/**
 * Auto-number counters (DBS-191 rule 2): one row per database holding the last number handed out.
 * A number is allocated inside the row-insert transaction, so a failed insert never consumes one and
 * a deleted row keeps its number. A missing row means 0, so no backfill is needed.
 */
export const dbAutoCounters = table('db_auto_counters', {
  databaseId: text('database_id')
    .primaryKey()
    .references(() => databases.id),
  lastValue: integer('last_value').notNull().default(0),
})
export const databaseViews = table(
  'db_views',
  {
    id: text('id').primaryKey(),
    databaseId: text('database_id')
      .notNull()
      .references(() => databases.id),
    name: text('name').notNull(),
    layout: text('layout')
      .$type<import('@learning-hub/core/databases/index').ViewLayout>()
      .notNull(),
    config: text('config', { mode: 'json' })
      .$type<import('@learning-hub/core/databases/index').ViewConfig>()
      .notNull(),
    position: text('position').notNull(),
  },
  (t) => [index('db_views_collection_idx').on(t.databaseId, t.position)],
)

// ─── Workspace tenancy and admin (bundle 9 slice 9g, spec 15.4/15.12/15.14) ──
//
// The tenant registry and everything the admin surface needs. Every table is
// workspace-keyed from birth; adding a workspace id to the pre-existing
// content tables is the MIG-002 expand/backfill/contract programme and a
// slice of its own. Device-local until hosted semantics exist (sync.ts
// SKIP_TABLES): membership mirrored from another device would double-seat a
// person or resurrect a revoked invite.

/**
 * The tenant registry (WCR-001). `page_workspaces` (bundle 2b) stays the
 * pages bundle's tree-scoping table; this is the tenant of record the admin
 * surface, plans and invites key on. Reconciling the two is follow-up work
 * owned by the pages bundle.
 */
export const workspaces = table(
  'workspaces',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    /** Public URL-facing name; unique across the service (WCR-002 rule 2). */
    slug: text('slug').notNull(),
    /** The one region this workspace's content lives in (PRM-220). Fixed at creation. */
    region: text('region').notNull().default('us'),
    /** Plan at creation is always free (WCR-001 rule 2); upgrades go through billing. */
    planId: text('plan_id').notNull().default('free'),
    createdBy: text('created_by').notNull(),
    /** The defaults snapshot the workspace was created with (WCR-003 rule 8). */
    createdWith: text('created_with', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    slugChangeCount: integer('slug_change_count').notNull().default(0),
    /** PRM-106 rule 1: proposed seat caps (`proposal`, no vendor number adopted). */
    memberLimit: integer('member_limit').notNull().default(5),
    guestLimit: integer('guest_limit').notNull().default(5),
    /** 'active' | 'held-for-support' (ADX-004 rule 5) | 'read-only-deleting' (ADX-006 rule 2). */
    state: text('state')
      .$type<'active' | 'held-for-support' | 'read-only-deleting'>()
      .notNull()
      .default('active'),
    /**
     * Bumped by every write that changes a role (PRM-102 rule 2). Cached effective roles carry the
     * revision they were read at, so one bump makes every entry in the workspace stale at once.
     */
    accessRevision: integer('access_revision').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [uniqueIndex('workspaces_slug_idx').on(t.slug)],
)

/** Old slugs that still redirect (WCR-002 rule 6); a slug is not reused while its redirect lives (rule 8). */
export const workspaceSlugRedirects = table(
  'workspace_slug_redirects',
  {
    oldSlug: text('old_slug').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    until: text('until').notNull(),
  },
  (t) => [index('workspace_slug_redirects_ws_idx').on(t.workspaceId)],
)

/** Members (ADX-001). `email` is the member's address; no presence, only a last-activity DATE (rule 2). */
export const workspaceMembers = table(
  'workspace_members',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    email: text('email').notNull(),
    displayName: text('display_name').notNull(),
    /** Built-in role name or the id of a row in workspace_roles (ADX-002). */
    role: text('role').notNull(),
    /**
     * 'active' | 'invited' | 'suspended' | 'deleted' (ADX-001 rule 1, extended by
     * PRM-108). A row is never hard-deleted: 'deleted' keeps the history and the
     * id a re-invite reuses.
     */
    state: text('state')
      .$type<'active' | 'invited' | 'suspended' | 'deleted'>()
      .notNull()
      .default('active'),
    /**
     * PRM-101 rule 2: the workspace-unique handle, stored lowercase so the plain
     * unique index below IS the case-insensitive uniqueness rule.
     */
    handle: text('handle'),
    /** PRM-101 rule 1: when the address was verified; null until then. */
    emailVerifiedAt: text('email_verified_at'),
    /**
     * PRM-108 and DAC-001: set when the principal is suspended or deleted; `state` says which.
     * One column for both, because a member is either active or deactivated, never both.
     */
    deactivatedAt: text('deactivated_at'),
    lastActivityDate: text('last_activity_date'),
    joinedAt: text('joined_at'),
    /**
     * COL-151 rule 9: when this member's first entry into this workspace was shown, so a second
     * device does not replay onboarding. Null means "never entered", which is different from
     * "entered and dismissed"; the rules are in `core/src/workspace-onboarding`.
     */
    onboardedAt: text('onboarded_at'),
    invitedBy: text('invited_by'),
    removedAt: text('removed_at'),
    /** 'transfer' | 'archive' | 'delete' once removed (ADX-003). */
    removalBranch: text('removal_branch'),
    /** Set while the member is deactivated (DAC-001): state is 'suspended' and these say why and by whom. */
    deactivatedBy: text('deactivated_by'),
    deactivationReason: text('deactivation_reason'),

    /**
     * MXP-001 (spec 15.107): the day this member's access lapses on its own, `YYYY-MM-DD` in the
     * workspace's timezone. Null means access does not end by date. The rules live in
     * `core/src/workspace/membership-end-date.ts`; this column only remembers the date.
     */
    endsAt: text('ends_at'),
    /**
     * The account actor this member row may be assumed by. NULL means no session can act as the
     * row (identity lane, migration 431).
     */
    actorId: text('actor_id'),
    /**
     * Epoch ms of the last write to this row (spec 11 PRM-102 rule 1, migration 495). A cached
     * effective role carries it and misses when it moves, so a role change is never served from a
     * remembered answer. Zero on rows written before the column existed.
     */
    updatedAt: integer('updated_at').notNull().default(0),
  },
  (t) => [
    uniqueIndex('workspace_members_ws_email_idx').on(t.workspaceId, t.email),
    index('workspace_members_ws_idx').on(t.workspaceId),
    // PRM-101 rule 2. SQLite treats NULLs as distinct, so members without a
    // handle yet never collide on this index.
    uniqueIndex('workspace_members_ws_handle_idx').on(t.workspaceId, t.handle),
    index('workspace_members_actor_idx').on(t.workspaceId, t.actorId),
  ],
)

/** Custom roles: a copy of a built-in with capabilities removed, never added (ADX-002 rule 2). */
export const workspaceRoles = table(
  'workspace_roles',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    name: text('name').notNull(),
    baseRole: text('base_role').notNull(),
    capabilities: text('capabilities', { mode: 'json' }).$type<string[]>().notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('workspace_roles_ws_name_idx').on(t.workspaceId, t.name)],
)

/**
 * Invites (INV-001). Only the token HASH is stored: the token appears in no
 * log, referrer or analytics event (rule 8) and the email link is the only
 * copy.
 */
export const workspaceInvites = table(
  'workspace_invites',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    email: text('email').notNull(),
    role: text('role').notNull(),
    tokenHash: text('token_hash').notNull(),
    invitedBy: text('invited_by').notNull(),
    expiresAt: text('expires_at').notNull(),
    acceptedAt: text('accepted_at'),
    acceptedBy: text('accepted_by'),
    revokedAt: text('revoked_at'),
    resendCount: integer('resend_count').notNull().default(0),
    lastSentAt: text('last_sent_at'),
    /** PRM-024 rule 3: set once the invite's only +7 day extension is used. */
    extendedAt: text('extended_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('workspace_invites_token_idx').on(t.tokenHash),
    index('workspace_invites_ws_email_idx').on(t.workspaceId, t.email),
  ],
)

/**
 * Invite creation rate counters (PRM-025 rule 4): attempts, not successes
 * (rule 2), counted in the database so a restart never resets them. One row
 * per scope and window; `scope` is 'principal_hour' or 'workspace_day'.
 */
export const inviteRateCounters = table(
  'invite_rate_counters',
  {
    scope: text('scope').notNull(),
    scopeId: text('scope_id').notNull(),
    windowStart: text('window_start').notNull(),
    count: integer('count').notNull().default(0),
  },
  (t) => [uniqueIndex('invite_rate_counters_pk').on(t.scope, t.scopeId, t.windowStart)],
)

/** Typed workspace settings (ADX-005); one row per changed key, defaults live in the core registry. */
export const workspaceSettings = table(
  'workspace_settings',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    key: text('key').notNull(),
    value: text('value', { mode: 'json' }).$type<unknown>().notNull(),
    updatedAt: text('updated_at').notNull(),
    updatedBy: text('updated_by').notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.key] })],
)

/** Join domains (INV-004); the switch is off until the domain verifies (rule 2). */
export const workspaceDomains = table(
  'workspace_domains',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    domain: text('domain').notNull(),
    verifiedAt: text('verified_at'),
    method: text('method'),
    verificationOk: integer('verification_ok', { mode: 'boolean' }).notNull().default(false),
    defaultRole: text('default_role'),
    joinEnabled: integer('join_enabled', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('workspace_domains_ws_domain_idx').on(t.workspaceId, t.domain)],
)

/** Scheduled workspace deletes (ADX-006); the record keeps ids and dates, no content (rule 9). */
export const workspaceDeletions = table(
  'workspace_deletions',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    scheduledAt: text('scheduled_at').notNull(),
    scheduledFor: text('scheduled_for').notNull(),
    requestedBy: text('requested_by').notNull(),
    canceledAt: text('canceled_at'),
    canceledBy: text('canceled_by'),
    confirmedAt: text('confirmed_at'),
    completedAt: text('completed_at'),
  },
  (t) => [index('workspace_deletions_ws_idx').on(t.workspaceId)],
)

/**
 * Workspace rules (WS-1, migration 662): a suspension, a legal hold, the owner's terms and who
 * accepted them. One current suspension and one hold per workspace; terms are versioned and the
 * newest version is the current one. The rules themselves live in `core/workspace/*`.
 */
export const workspaceSuspensions = table('workspace_suspensions', {
  workspaceId: text('workspace_id')
    .primaryKey()
    .references(() => workspaces.id),
  reason: text('reason').notNull(),
  sinceMs: integer('since_ms').notNull(),
  endsAtMs: integer('ends_at_ms'),
  setBy: text('set_by').notNull(),
})

export const workspaceLegalHolds = table('workspace_legal_holds', {
  workspaceId: text('workspace_id')
    .primaryKey()
    .references(() => workspaces.id),
  authorityRef: text('authority_ref').notNull(),
  endsAtMs: integer('ends_at_ms'),
  openEnded: integer('open_ended', { mode: 'boolean' }).notNull().default(false),
  sinceMs: integer('since_ms').notNull(),
  setBy: text('set_by').notNull(),
})

export const workspaceTerms = table(
  'workspace_terms',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    version: integer('version').notNull(),
    text: text('text').notNull(),
    setBy: text('set_by').notNull(),
    setAt: text('set_at').notNull(),
  },
  (t) => [uniqueIndex('workspace_terms_ws_version_idx').on(t.workspaceId, t.version)],
)

export const workspaceTermsAcceptances = table(
  'workspace_terms_acceptances',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    memberId: text('member_id').notNull(),
    version: integer('version').notNull(),
    acceptedAt: text('accepted_at').notNull(),
    timezone: text('timezone').notNull(),
    invitationId: text('invitation_id').notNull(),
  },
  (t) => [uniqueIndex('workspace_terms_acc_member_idx').on(t.workspaceId, t.memberId, t.version)],
)

/**
 * What the owner was last told about each limit (WS-2, migration 663, ALW-002 rule 1 and ALW-003
 * rule 4): one row per workspace and limit, so a warning is told once per continuous approach and a
 * dismissal lasts until the state clears. The decision is `core/admin/limit-warnings.ts`.
 */
export const limitWarningLedger = table(
  'limit_warning_ledger',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    limitKey: text('limit_key').notNull(),
    lastNotifiedState: text('last_notified_state').notNull(),
    dismissedForApproach: integer('dismissed_for_approach', { mode: 'boolean' })
      .notNull()
      .default(false),
  },
  (t) => [uniqueIndex('limit_warning_ledger_ws_key_idx').on(t.workspaceId, t.limitKey)],
)

/** Invitation mail delivery events (WS-2, MLG-001 to MLG-003, migration 664). Append-only: each row
 * is one mail system event or one owner resend, and the latest row is the invitation's mail state. */
export const inviteMailEvents = table(
  'invite_mail_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    inviteId: text('invite_id').notNull(),
    address: text('address').notNull(),
    state: text('state').notNull(),
    bounceKind: text('bounce_kind'),
    actorId: text('actor_id'),
    source: text('source').notNull(),
    at: text('at').notNull(),
  },
  (t) => [index('invite_mail_events_ws_invite_idx').on(t.workspaceId, t.inviteId)],
)

/**
 * The workspace audit record (ADX-001 rule 10). Append-only: corrections are
 * new entries, never edits. The spec pointed at PRM-040's audit table; none
 * exists for admin actions, so this slice adds a workspace-scoped one the
 * permissions bundle's global audit can absorb later.
 */
export const workspaceAuditLog = table(
  'workspace_audit_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull(),
    actor: text('actor').notNull(),
    action: text('action').notNull(),
    target: text('target').notNull(),
    oldValue: text('old_value', { mode: 'json' }).$type<unknown>(),
    newValue: text('new_value', { mode: 'json' }).$type<unknown>(),
    at: text('at').notNull(),
    // 415 (PRM-040, PRM-042, PRM-043, PRM-044, PRM-047). Added columns; rows written before them keep
    // the defaults, and a null `prev_hash` marks a legacy row the chain walk skips.
    actorType: text('actor_type').notNull().default('principal'),
    actorTokenId: text('actor_token_id'),
    onBehalfOf: text('on_behalf_of'),
    surface: text('surface').notNull().default('web'),
    surfaceDetail: text('surface_detail'),
    targetTitle: text('target_title'),
    capabilityId: text('capability_id'),
    prevHash: text('prev_hash'),
    clientMetaJson: text('client_meta_json'),
  },
  (t) => [
    index('workspace_audit_log_ws_at_idx').on(t.workspaceId, t.at),
    index('workspace_audit_log_ws_action_idx').on(t.workspaceId, t.action, t.at),
  ],
)
/** Saved audit filters (PRM-045 rule 5): a named query per principal, never its results. */
export const auditSavedFilters = table(
  'audit_saved_filters',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    principalId: text('principal_id').notNull(),
    name: text('name').notNull(),
    filterJson: text('filter_json', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('audit_saved_filters_name_uq').on(t.workspaceId, t.principalId, t.name)],
)
/** Page access grants (PRM-004 to PRM-008): who holds which role on a page or its tree. */
export const accessGrants = table(
  'access_grants',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    scope: text('scope').notNull().default('page'),
    principalKind: text('principal_kind').notNull().default('user'),
    principalId: text('principal_id').notNull(),
    role: text('role').notNull(),
    effect: text('effect').notNull().default('allow'),
    expiresAtMs: integer('expires_at_ms'),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('access_grants_principal_uq').on(
      t.workspaceId,
      t.pageId,
      t.principalKind,
      t.principalId,
    ),
    index('access_grants_page_idx').on(t.workspaceId, t.pageId),
  ],
)
/** Share links (PRM-010): the token is never stored, only its SHA-256. */
export const accessLinks = table(
  'access_links',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    role: text('role').notNull(),
    expiresAtMs: integer('expires_at_ms'),
    revokedAtMs: integer('revoked_at_ms'),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('access_links_hash_uq').on(t.tokenHash),
    index('access_links_page_idx').on(t.workspaceId, t.pageId),
  ],
)
// ─── Forms (bundle 9 slice 9b) ──────────────────────────────────────────────

/**
 * Forms (FFM-001, spec 14.2): a form is a saved view over exactly one
 * database that writes rows. There is no second response store: a
 * submission is a database row, and the metadata linking it back to the
 * form lives on `form_submission_keys` and the row's properties. `settings`
 * is the JSON document the core model owns (identity, closing rules,
 * confirmation, notify, timezone, language). `publicId` is the unguessable
 * link id, separate from the form id (FRS-001 rule 3).
 */
export const forms = table(
  'forms',
  {
    id: text('id').primaryKey(),
    databaseId: text('database_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    ownerId: text('owner_id').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    state: text('state')
      .$type<'draft' | 'published' | 'closed' | 'broken'>()
      .notNull()
      .default('draft'),
    publicId: text('public_id'),
    publicIdRotatedAt: text('public_id_rotated_at'),
    /** Scheduled opening (SOP-001, spec 14.50): the instant the form starts
     * accepting responses, ISO UTC, and the zone the owner stated so the
     * moment reads back in the zone they chose. Null means it opens on
     * publish, which is the behaviour every existing form keeps. */
    opensAt: text('opens_at'),
    opensAtTz: text('opens_at_tz'),
    closesAt: text('closes_at'),
    /** A stated window per attempt (TMF-001, spec 14.127), in whole minutes.
     * Null means an untimed form. The attempt copies it at start, so
     * changing this never moves the finish line of a running attempt. */
    timeLimitMinutes: integer('time_limit_minutes'),
    maxResponses: integer('max_responses'),
    closedReason: text('closed_reason').$type<'switch' | 'date' | 'count'>(),
    /** ORP-001 (spec 14.118): off, one per account, or one per verified
     * address. A form property, so every surface is held to the same limit. */
    oneResponsePer: text('one_response_per')
      .$type<'off' | 'account' | 'email'>()
      .notNull()
      .default('off'),
    settings: text('settings', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('forms_database_idx').on(t.databaseId),
    index('forms_workspace_idx').on(t.workspaceId),
    index('forms_public_id_idx').on(t.publicId),
  ],
)
export type FormRow = typeof forms.$inferSelect

/**
 * Who answered, for the one-response-per-respondent limit (ORP-001). The key is
 * a hash of the normalized identity, never the address itself: a leaked table
 * must not be a list of who answered what (RRM's stance). No IP, no
 * fingerprint, no user agent, because the metadata stance refuses them.
 */
export const formResponseIdentities = table(
  'form_response_identities',
  {
    formId: text('form_id').notNull(),
    /** sha256 of `<mode>:<normalized identity>`. */
    identityKey: text('identity_key').notNull(),
    responseId: text('response_id').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('form_response_identities_key_idx').on(t.formId, t.identityKey)],
)
export type FormResponseIdentityRow = typeof formResponseIdentities.$inferSelect

/**
 * Form fields (FFM-002): one per mapped property, with the form's own
 * label, help and rules — view settings that never overwrite the property
 * (FFM-001 rule 2). `position` is an integer index in render order.
 */
export const formFields = table(
  'form_fields',
  {
    id: text('id').primaryKey(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    propertyId: text('property_id').notNull(),
    propertyType: text('property_type').notNull(),
    label: text('label').notNull(),
    help: text('help').notNull().default(''),
    required: integer('required', { mode: 'boolean' }).notNull().default(false),
    readOnly: integer('read_only', { mode: 'boolean' }).notNull().default(false),
    position: integer('position').notNull(),
    sectionId: text('section_id'),
    defaultValue: text('default_value', { mode: 'json' }),
    rules: text('rules', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('form_fields_form_idx').on(t.formId, t.position)],
)
export type FormFieldRow = typeof formFields.$inferSelect

/**
 * Form versions (FFM-008): one per publish, never per keystroke, so the
 * history is a list of what submitters saw. `definition` holds the field
 * set, conditions, validation rules and the consent text (FRS-006 rule 5),
 * never submissions.
 */
export const formVersions = table(
  'form_versions',
  {
    id: text('id').primaryKey(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    definition: text('definition', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    consentText: text('consent_text').notNull().default(''),
    publishedBy: text('published_by').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('form_versions_form_idx').on(t.formId, t.createdAt)],
)
export type FormVersionRow = typeof formVersions.$inferSelect

/**
 * Idempotency keys (FRS-004): unique per form, stored hashed (rule 9), so a
 * retried submit returns the original row instead of writing a second one.
 */
export const formSubmissionKeys = table(
  'form_submission_keys',
  {
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    keyHash: text('key_hash').notNull(),
    rowId: text('row_id').notNull(),
    formVersionId: text('form_version_id'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('form_submission_keys_unique_idx').on(t.formId, t.keyHash)],
)
export type FormSubmissionKeyRow = typeof formSubmissionKeys.$inferSelect

/**
 * Submission tokens (FRS-009): single-purpose, one per submission, lets the
 * submitter see their own confirmation and nothing else (rules 2 and 8).
 * Stored hashed like the idempotency keys.
 */
export const formSubmissionTokens = table(
  'form_submission_tokens',
  {
    tokenHash: text('token_hash').primaryKey(),
    rowId: text('row_id').notNull(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('form_submission_tokens_row_idx').on(t.rowId)],
)
export type FormSubmissionTokenRow = typeof formSubmissionTokens.$inferSelect

/**
 * Form drafts (FFM-004): server-side answers for save-and-resume, kept 30
 * days (`proposal`, rule 5) and deleted on submit (rule 6). The token hash
 * identifies the draft; the answers never live in the browser token
 * (rule 4).
 */
export const formDrafts = table(
  'form_drafts',
  {
    id: text('id').primaryKey(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    tokenHash: text('token_hash').notNull(),
    answers: text('answers', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    createdAt: text('created_at').notNull(),
    expiresAt: text('expires_at').notNull(),
  },
  (t) => [index('form_drafts_token_idx').on(t.tokenHash)],
)
export type FormDraftRow = typeof formDrafts.$inferSelect

/**
 * Abuse counters (FRS-005): refused submissions aggregated per form, kind
 * and day. No raw client addresses are stored, only a salted hash inside
 * `kind`-scoped bookkeeping done by the repo (rule 10 and the Data note).
 */
export const formAbuseEvents = table(
  'form_abuse_events',
  {
    id: text('id').primaryKey(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    kind: text('kind').notNull(),
    day: text('day').notNull(),
    count: integer('count').notNull().default(0),
  },
  (t) => [index('form_abuse_events_form_day_idx').on(t.formId, t.day)],
)
export type FormAbuseEventRow = typeof formAbuseEvents.$inferSelect

/**
 * Form uploads (FFM-006): file metadata for submissions; bytes live in the
 * shared media storage keyed by hash (rule 4: the same file twice is stored
 * once).
 */
export const formUploads = table(
  'form_uploads',
  {
    id: text('id').primaryKey(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    submissionId: text('submission_id'),
    hash: text('hash').notNull(),
    filename: text('filename').notNull(),
    mime: text('mime').notNull(),
    bytes: integer('bytes').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('form_uploads_form_idx').on(t.formId), index('form_uploads_hash_idx').on(t.hash)],
)
export type FormUploadRow = typeof formUploads.$inferSelect

/**
 * Submissions (FRS-002): the response rows. The spec's rule is "no second
 * store — the response is a database row"; database row persistence does
 * not exist in the tree yet (the typed contracts from bundle 5 are
 * storage-free), so this side table is the row store the spec allows
 * ("new columns on the row or a side table"), keyed by the database the
 * form targets. When database row persistence lands, these rows reconcile
 * onto it. `values` is the cell map keyed by property id; `status` is the
 * inbox triage state (new, read, archived); `submitterAccountId` is null
 * for anonymous (FRS-006 rule 3); `editPrevious` keeps the pre-edit values
 * so the owner can see what changed (FRS-009 rule 6).
 */
export const formSubmissions = table(
  'form_submissions',
  {
    id: text('id').primaryKey(),
    // No FK to forms: deleting a form deletes no rows (FFM-001 rule 7), so
    // a submission can outlive its form by design.
    formId: text('form_id').notNull(),
    formVersionId: text('form_version_id'),
    databaseId: text('database_id').notNull(),
    title: text('title').notNull().default(''),
    values: text('values', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    status: text('status').$type<'new' | 'read' | 'archived'>().notNull().default('new'),
    submitterAccountId: text('submitter_account_id'),
    // EMB-004 rule 2: a single-question embed answers one question and marks
    // the response partial, so analytics can count it apart (rule 9).
    partial: integer('partial').notNull().default(0),
    editedAt: text('edited_at'),
    editPrevious: text('edit_previous', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    /** TMF-001 rule 4: when the attempt's clock started, and whether the person
     * or the clock sent this response. Stored, never inferred later, so the
     * inbox can tell an expired response from a deliberate one. */
    startedAt: text('started_at'),
    submittedBy: text('submitted_by').$type<'person' | 'timeout'>(),
    extensionMinutes: integer('extension_minutes'),
    /** FPF-002 rule 3: which prefilled fields the person changed. Marks only; the
     * prefilled original is never stored (rule 6). Null when nothing was prefilled. */
    prefill: text('prefill', { mode: 'json' }).$type<Record<string, { changed: boolean }> | null>(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    index('form_submissions_form_idx').on(t.formId, t.createdAt),
    index('form_submissions_database_idx').on(t.databaseId),
  ],
)
export type FormSubmissionRow = typeof formSubmissions.$inferSelect

/**
 * Attempts on a timed form (TMF-001, spec 14.127). One row per respondent's
 * run: the token hash (never the token), the minutes granted at start, any
 * extension, and when it was submitted. The clock is server state, so a
 * refresh or a second tab finds the same start and buys no time.
 */
export const formAttempts = table(
  'form_attempts',
  {
    tokenHash: text('token_hash').primaryKey(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    startedAt: text('started_at').notNull(),
    minutes: integer('minutes').notNull(),
    extensionMinutes: integer('extension_minutes').notNull().default(0),
    submittedAt: text('submitted_at'),
  },
  (t) => [index('form_attempts_form_idx').on(t.formId, t.startedAt)],
)
export type FormAttemptRow = typeof formAttempts.$inferSelect

/**
 * Deletion requests (FRS-006 rule 10): a submitter cannot delete their own
 * response in the first release; they ask the owner, and the request lands
 * here as a task. No FK to forms or submissions: a request must outlive a
 * deleted form so the owner can still see it was made.
 */
export const formDeletionRequests = table(
  'form_deletion_requests',
  {
    id: text('id').primaryKey(),
    formId: text('form_id').notNull(),
    submissionId: text('submission_id').notNull(),
    status: text('status').$type<'open' | 'deleted' | 'declined'>().notNull().default('open'),
    createdAt: text('created_at').notNull(),
    resolvedAt: text('resolved_at'),
    resolvedBy: text('resolved_by'),
  },
  (t) => [index('form_deletion_requests_form_idx').on(t.formId, t.status)],
)
export type FormDeletionRequestRow = typeof formDeletionRequests.$inferSelect

/**
 * Owner-action log for forms (FRS-005 rule 8 "the action is logged", FFM-008
 * restore): who did what, with a small JSON detail (counts and ids, never
 * response bodies).
 */
export const formAuditLog = table(
  'form_audit_log',
  {
    id: text('id').primaryKey(),
    formId: text('form_id').notNull(),
    actor: text('actor').notNull(),
    action: text('action').notNull(),
    detail: text('detail', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('form_audit_log_form_idx').on(t.formId, t.createdAt)],
)
export type FormAuditLogRow = typeof formAuditLog.$inferSelect

/**
 * Embed settings (EMB-001): one row per form that may be framed. `mode` is
 * 'restricted' (only these origins) or 'anyone' (every HTTPS origin); an empty
 * `allowedOrigins` in restricted mode means nobody may embed. Stored per form
 * and audited, because it decides who can show someone else's form (rule 10).
 */
export const formEmbeds = table('form_embeds', {
  formId: text('form_id')
    .primaryKey()
    .references(() => forms.id),
  mode: text('mode').$type<'restricted' | 'anyone'>().notNull().default('restricted'),
  allowedOrigins: text('allowed_origins', { mode: 'json' }).$type<string[]>().notNull(),
  // EMB-004 rule 4: the owner may turn off the "open the full form" link a
  // single-question embed offers after submission. On unless turned off.
  singleQuestionFullLink: integer('single_question_full_link').notNull().default(1),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})
export type FormEmbedRow = typeof formEmbeds.$inferSelect

/**
 * Upload bytes by content hash (FFM-006 rule 4): the same file uploaded twice
 * is stored once and every `form_uploads` row references it. Bytes are kept
 * as base64 text because the schema has no blob column type anywhere yet;
 * this table is the single place to swap for file storage later.
 */
export const formUploadBlobs = table('form_upload_blobs', {
  hash: text('hash').primaryKey(),
  mime: text('mime').notNull(),
  bytes: integer('bytes').notNull(),
  dataBase64: text('data_base64').notNull(),
  createdAt: text('created_at').notNull(),
})
export type FormUploadBlobRow = typeof formUploadBlobs.$inferSelect

// ─── Database import runs and export audit (bundle 10, DBS-314 and DBS-177) ──
//
// Both tables are device-local (sync.ts SKIP_TABLES). A run lists exactly what
// one import created so rollback can remove exactly that; `stamp` is the
// timestamp the import gave its rows, so a row with a later updated time was
// edited after the import. Audit rows are one per export.

export const databaseImportRuns = table('database_import_runs', {
  id: text('id').primaryKey(),
  databaseId: text('database_id').notNull(),
  workspaceId: text('workspace_id').notNull(),
  source: text('source').$type<'csv' | 'json' | 'trello' | 'markdown'>().notNull(),
  createdDatabase: integer('created_database', { mode: 'boolean' }).notNull().default(false),
  rowIds: text('row_ids', { mode: 'json' }).$type<string[]>().notNull(),
  propertyIds: text('property_ids', { mode: 'json' }).$type<string[]>().notNull(),
  options: text('options', { mode: 'json' })
    .$type<{ propertyId: string; optionId: string }[]>()
    .notNull(),
  stamp: integer('stamp').notNull(),
  createdAt: integer('created_at').notNull(),
  rolledBackAt: integer('rolled_back_at'),
})
export type DatabaseImportRunRow = typeof databaseImportRuns.$inferSelect

// DBS-312: the last mapping per (database, source signature). `columns` holds
// the remembered column list from core `rememberColumns`.
export const databaseImportMappings = table(
  'database_import_mappings',
  {
    databaseId: text('database_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    signature: text('signature').notNull(),
    columns: text('columns', { mode: 'json' }).$type<RememberedColumn[]>().notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.databaseId, t.signature] })],
)

export const databaseExportAudit = table('database_export_audit', {
  id: text('id').primaryKey(),
  databaseId: text('database_id').notNull(),
  workspaceId: text('workspace_id').notNull(),
  format: text('format').$type<'csv' | 'markdown' | 'json'>().notNull(),
  rowCount: integer('row_count').notNull(),
  createdAt: integer('created_at').notNull(),
})
export type DatabaseExportAuditRow = typeof databaseExportAudit.$inferSelect

// ─── Vault attachments, canvases and import runs (PR D, migration 063) ──────
//
// All four tables are device-local (sync.ts SKIP_TABLES). Bytes are base64 text
// because the schema has no blob column type; `workspace_file_blobs` is the one
// place to swap for real file storage later.

export const workspaceFileBlobs = table('workspace_file_blobs', {
  hash: text('hash').primaryKey(),
  bytes: integer('bytes').notNull(),
  dataBase64: text('data_base64').notNull(),
  createdAt: integer('created_at').notNull(),
})

export const workspaceFiles = table(
  'workspace_files',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    name: text('name').notNull(),
    mime: text('mime').notNull(),
    bytes: integer('bytes').notNull(),
    hash: text('hash')
      .notNull()
      .references(() => workspaceFileBlobs.hash),
    createdAt: integer('created_at').notNull(),
    deletedAt: integer('deleted_at'),
    /**
     * The workspace vault epoch this row's content was written under (migration 622, ENC-294). A
     * trigger stamps it from the epoch in force on every insert and every rewrite, so every writer
     * produces it. 1 means the row predates the column, and the true epoch was never recorded.
     */
    vaultEpoch: integer('vault_epoch').notNull().default(1),
  },
  (t) => [index('workspace_files_workspace_idx').on(t.workspaceId, t.deletedAt)],
)
export type WorkspaceFileRow = typeof workspaceFiles.$inferSelect

export const workspaceCanvases = table(
  'workspace_canvases',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    title: text('title').notNull(),
    doc: text('doc', { mode: 'json' }).$type<CanvasDoc>().notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    deletedAt: integer('deleted_at'),
    /**
     * The workspace vault epoch this row's content was written under (migration 622, ENC-294). A
     * trigger stamps it from the epoch in force on every insert and every rewrite, so every writer
     * produces it. 1 means the row predates the column, and the true epoch was never recorded.
     */
    vaultEpoch: integer('vault_epoch').notNull().default(1),
  },
  (t) => [index('workspace_canvases_workspace_idx').on(t.workspaceId, t.deletedAt)],
)
export type WorkspaceCanvasRow = typeof workspaceCanvases.$inferSelect

export const vaultImportRuns = table('vault_import_runs', {
  id: text('id').primaryKey(),
  workspaceId: text('workspace_id')
    .notNull()
    .references(() => pageWorkspaces.id),
  pageIds: text('page_ids', { mode: 'json' }).$type<string[]>().notNull(),
  fileIds: text('file_ids', { mode: 'json' }).$type<string[]>().notNull(),
  canvasIds: text('canvas_ids', { mode: 'json' }).$type<string[]>().notNull(),
  overwrittenIds: text('overwritten_ids', { mode: 'json' }).$type<string[]>().notNull(),
  summary: text('summary', { mode: 'json' }).$type<Record<string, number>>().notNull(),
  stamp: integer('stamp').notNull(),
  createdAt: integer('created_at').notNull(),
  undoneAt: integer('undone_at'),
})
export type VaultImportRunRow = typeof vaultImportRuns.$inferSelect

/* ─────────────── Collaboration: comments, suggestions, sharing, link index ───────────────
 * Spec 04 PGS-310 to PGS-325 and spec 05 KNW-240 to KNW-250. These live in their own tables so
 * the shared page tables stay untouched by this lane. Fresh databases get them from
 * schema-ddl; existing databases get them from migrations 070 to 075.
 */

/** One comment thread: inline when `blockId` is set, the page footer discussion when it is null. */
export const commentThreads = table(
  'comment_threads',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    /** Null for the page level discussion, which has no anchor. */
    blockId: text('block_id'),
    /** Code point offsets into the block text; null for the footer discussion. */
    startOffset: integer('start_offset'),
    endOffset: integer('end_offset'),
    /** Text as written at anchor time, at most 200 characters. */
    quote: text('quote'),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
    resolvedAt: integer('resolved_at'),
    resolvedBy: text('resolved_by'),
    /** Set when an edit removed the anchored text; the thread waits for a reanchor. */
    orphanedAt: integer('orphaned_at'),
    deletedAt: integer('deleted_at'),
  },
  (t) => [
    index('comment_threads_page_idx').on(t.pageId, t.resolvedAt),
    index('comment_threads_block_idx').on(t.blockId),
  ],
)
export type CommentThreadRow = typeof commentThreads.$inferSelect

/** One comment in a thread. `replyToId` is only used by the flat footer discussion. */
export const commentComments = table(
  'comment_comments',
  {
    id: text('id').primaryKey(),
    threadId: text('thread_id')
      .notNull()
      .references(() => commentThreads.id, { onDelete: 'cascade' }),
    /** The top level comment a footer reply answers, so replies never nest deeper than one. */
    replyToId: text('reply_to_id'),
    body: text('body').notNull(),
    authorId: text('author_id').notNull(),
    createdAt: integer('created_at').notNull(),
    editedAt: integer('edited_at'),
    deletedAt: integer('deleted_at'),
    /** Set when a moderator hid the comment; readers stop seeing it (spec 09 COL-026). */
    hiddenAt: integer('hidden_at'),
    hiddenBy: text('hidden_by'),
    hideReason: text('hide_reason'),
    /** Up to five previous bodies for moderators, newest last, never shown to readers. */
    previousVersionsJson: text('previous_versions_json'),
  },
  (t) => [index('comment_comments_thread_idx').on(t.threadId, t.createdAt)],
)
export type CommentCommentRow = typeof commentComments.$inferSelect

/** One reader's report of a comment; page admins hear about it, the author does not. */
export const commentReports = table(
  'comment_reports',
  {
    id: text('id').primaryKey(),
    commentId: text('comment_id')
      .notNull()
      .references(() => commentComments.id, { onDelete: 'cascade' }),
    reporterId: text('reporter_id').notNull(),
    reason: text('reason').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('comment_reports_comment_idx').on(t.commentId)],
)
export type CommentReportRow = typeof commentReports.$inferSelect

/** One reaction per person per comment per emoji, so a merge is a set union (COL-027). */
export const commentReactions = table(
  'comment_reactions',
  {
    commentId: text('comment_id')
      .notNull()
      .references(() => commentComments.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    emoji: text('emoji').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.commentId, t.userId, t.emoji] }),
    index('comment_reactions_comment_idx').on(t.commentId),
  ],
)
export type CommentReactionRow = typeof commentReactions.$inferSelect

/** A person mentioned in a comment, with the time the notification went out. */
export const commentMentions = table(
  'comment_mentions',
  {
    commentId: text('comment_id')
      .notNull()
      .references(() => commentComments.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    notifiedAt: integer('notified_at'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.commentId, t.userId] })],
)
export type CommentMentionRow = typeof commentMentions.$inferSelect

/** One approval rule per page (spec 09 COL-038). */
export const reviewRules = table(
  'review_rules',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    requiredApprovals: integer('required_approvals').notNull(),
    /** JSON array of reviewer ids. */
    reviewerIds: text('reviewer_ids').notNull(),
    selfApproval: integer('self_approval').notNull().default(0),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('review_rules_page_idx').on(t.pageId)],
)

export type ReviewRuleRow = typeof reviewRules.$inferSelect

/** One decision on one page version (spec 09 COL-038). */
export const reviewApprovals = table(
  'review_approvals',
  {
    id: text('id').primaryKey(),
    ruleId: text('rule_id')
      .notNull()
      .references(() => reviewRules.id),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    versionHash: text('version_hash').notNull(),
    reviewerId: text('reviewer_id').notNull(),
    /** approved or rejected. */
    decision: text('decision').notNull(),
    comment: text('comment'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('review_approvals_page_idx').on(t.pageId, t.versionHash),
    index('review_approvals_rule_idx').on(t.ruleId, t.reviewerId),
  ],
)

export type ReviewApprovalRow = typeof reviewApprovals.$inferSelect
/** One collaboration digest that went out (spec 09 COL-039). */
export const digestRuns = table(
  'digest_runs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    periodStart: integer('period_start').notNull(),
    periodEnd: integer('period_end').notNull(),
    eventCount: integer('event_count').notNull(),
    sentAt: integer('sent_at').notNull(),
  },
  (t) => [index('digest_runs_user_idx').on(t.userId, t.periodEnd)],
)

export type DigestRunRow = typeof digestRuns.$inferSelect

/** One collaboration event a digest carried (spec 09 COL-039 rule 5). */
export const digestDeliveries = table(
  'digest_deliveries',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    /** The feed's key for the event, so any source table can supply one. */
    eventKey: text('event_key').notNull(),
    runId: text('run_id').notNull(),
    deliveredAt: integer('delivered_at').notNull(),
  },
  (t) => [index('digest_deliveries_user_idx').on(t.userId, t.eventKey)],
)

export type DigestDeliveryRow = typeof digestDeliveries.$inferSelect
/** A reader's mark on a thread: the newest activity they have seen (spec 09 COL-029). */
export const commentInboxState = table(
  'comment_inbox_state',
  {
    userId: text('user_id').notNull(),
    threadId: text('thread_id')
      .notNull()
      .references(() => commentThreads.id, { onDelete: 'cascade' }),
    /** Null means marked read before any activity, which the unread rule reads as time zero. */
    readAt: integer('read_at'),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.threadId] }),
    index('comment_inbox_state_thread_idx').on(t.threadId),
  ],
)
export type CommentInboxStateRow = typeof commentInboxState.$inferSelect

/** A watched page's new threads join the reader's inbox without a mention. */
export const commentPageWatches = table(
  'comment_page_watches',
  {
    userId: text('user_id').notNull(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.pageId] }),
    index('comment_page_watches_page_idx').on(t.pageId),
  ],
)
export type CommentPageWatchRow = typeof commentPageWatches.$inferSelect

/** One suggestion: an insert or a delete proposed against a block range. */
export const pageSuggestions = table(
  'page_suggestions',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    blockId: text('block_id').notNull(),
    // The suggestion model (core `collaboration/suggesting`) carries a replace as well as an
    // insert and a delete, and a replace names the text that takes the struck range's place.
    kind: text('kind').$type<'insert' | 'delete' | 'replace'>().notNull(),
    payload: text('payload', { mode: 'json' })
      .$type<{ startOffset: number; endOffset: number; text: string; replacement?: string }>()
      .notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    state: text('state').$type<'open' | 'accepted' | 'rejected' | 'stale'>().notNull(),
    decidedBy: text('decided_by'),
    decidedAt: integer('decided_at'),
    baseRevision: integer('base_revision').notNull(),
  },
  (t) => [index('page_suggestions_page_idx').on(t.pageId, t.state)],
)
export type PageSuggestionRow = typeof pageSuggestions.$inferSelect

// ─── Publishing a page to the web (PGS-290 to PGS-295, migration 427) ───────

/**
 * One row per page that has ever been published. A taken down row keeps its token hash, so
 * turning publish back on restores the same address and an address is never handed to a second
 * page. `parentPublication` records the page whose "children publish too" created this row.
 */
export const publishedPages = table(
  'published_pages',
  {
    pageId: text('page_id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    includeChildren: integer('include_children', { mode: 'boolean' }).notNull().default(false),
    searchIndex: integer('search_index', { mode: 'boolean' }).notNull().default(false),
    visibleProperties: text('visible_properties', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default([]),
    parentPublication: text('parent_publication'),
    publishedBy: text('published_by').notNull(),
    publishedAt: integer('published_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    expiresAt: integer('expires_at'),
    revokedAt: integer('revoked_at'),
    revokedBy: text('revoked_by'),
    revokedReason: text('revoked_reason'),
    reminderSentAt: integer('reminder_sent_at'),
  },
  (t) => [
    uniqueIndex('published_pages_token_hash_uq').on(t.tokenHash),
    index('published_pages_workspace_idx').on(t.workspaceId, t.revokedAt),
    index('published_pages_parent_idx').on(t.parentPublication),
  ],
)

/** The addresses this install has retired; a token can never come back on another page. */
export const publishedPageTokens = table('published_page_tokens', {
  tokenHash: text('token_hash').primaryKey(),
  pageId: text('page_id').notNull(),
  retiredAt: integer('retired_at').notNull(),
})

/** What a visitor reported about a published page, keyed by a reporter key, never an address. */
export const pageReports = table(
  'page_reports',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pageId: text('page_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    reason: text('reason').notNull(),
    detail: text('detail'),
    reporterKey: text('reporter_key').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('page_reports_token_time_idx').on(t.tokenHash, t.createdAt),
    index('page_reports_page_idx').on(t.pageId),
  ],
)

/** A request to open a page, with the level asked for and the note that came with it. */
export const accessRequests = table(
  'access_requests',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    userId: text('user_id').notNull(),
    level: text('level').$type<'full' | 'edit' | 'comment' | 'view'>().notNull(),
    note: text('note').notNull(),
    state: text('state').$type<'open' | 'approved' | 'denied' | 'expired'>().notNull(),
    createdAt: integer('created_at').notNull(),
    decidedBy: text('decided_by'),
    decidedAt: integer('decided_at'),
  },
  (t) => [
    index('access_requests_page_idx').on(t.pageId, t.state),
    index('access_requests_user_idx').on(t.userId, t.createdAt),
  ],
)
export type AccessRequestRow = typeof accessRequests.$inferSelect

/** A person outside the workspace invited to one or more pages. */
export const pageGuests = table(
  'page_guests',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    email: text('email').notNull(),
    level: text('level').$type<'view' | 'comment' | 'edit'>().notNull(),
    /** Language the invite mail is written in. */
    language: text('language').$type<'en' | 'ar'>().notNull(),
    invitedBy: text('invited_by').notNull(),
    invitedAt: integer('invited_at').notNull(),
    expiresAt: integer('expires_at').notNull(),
    acceptedAt: integer('accepted_at'),
    removedAt: integer('removed_at'),
    /** Set once the person has an account and the guest became a member. */
    userId: text('user_id'),
  },
  (t) => [index('page_guests_workspace_idx').on(t.workspaceId, t.removedAt)],
)
export type PageGuestRow = typeof pageGuests.$inferSelect

/** Which pages a guest may open. */
export const guestPageAccess = table(
  'guest_page_access',
  {
    guestId: text('guest_id')
      .notNull()
      .references(() => pageGuests.id, { onDelete: 'cascade' }),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.guestId, t.pageId] })],
)
export type GuestPageAccessRow = typeof guestPageAccess.$inferSelect

/** One indexed link occurrence (KNW-242): no page body, no snippet. */
export const linkIndexRows = table(
  'link_index_rows',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    targetKind: text('target_kind')
      .$type<'page' | 'block' | 'heading' | 'alias' | 'card'>()
      .notNull(),
    targetId: text('target_id').notNull(),
    linkType: text('link_type').$type<'link' | 'embed' | 'mention'>().notNull(),
    context: text('context').notNull(),
    displayText: text('display_text').notNull(),
    line: integer('line').notNull(),
    contentHash: text('content_hash').notNull(),
    /** Which step of the fixed resolution order matched (KNW-247). */
    resolvedKind: text('resolved_kind').$type<
      'page-id' | 'block-id' | 'heading-id' | 'alias' | 'title' | 'none' | 'card-id'
    >(),
    /** The text the person typed, kept so a rename needs no re-parse. */
    typedTarget: text('typed_target'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('link_index_rows_page_idx').on(t.workspaceId, t.pageId),
    index('link_index_rows_target_idx').on(t.workspaceId, t.targetId),
    /** One card's references are read by kind and id (KNW-320, migration 712). */
    index('link_index_rows_card_idx').on(t.workspaceId, t.targetKind, t.targetId),
  ],
)
export type LinkIndexRow = typeof linkIndexRows.$inferSelect

/** One row per workspace: when the index was built and the body hash of each page. */
export const linkIndexState = table('link_index_state', {
  workspaceId: text('workspace_id').primaryKey(),
  builtAt: integer('built_at'),
  lastRunAt: integer('last_run_at'),
  /** The application index version this index was built with (KNW-243 rule 4); null when unknown. */
  indexVersion: integer('index_version'),
  contentHashes: text('content_hashes', { mode: 'json' }).$type<Record<string, string>>().notNull(),
  updatedAt: integer('updated_at').notNull(),
})
export type LinkIndexStateRow = typeof linkIndexState.$inferSelect

/** Quarantined index rows (spec 05 KNW-244): evidence a repair set aside, never served. */
export const linkIndexQuarantine = table(
  'link_index_quarantine',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    rowKey: text('row_key').notNull(),
    pageId: text('page_id'),
    reason: text('reason').notNull(),
    payload: text('payload').notNull(),
    quarantinedAt: integer('quarantined_at').notNull(),
  },
  (t) => [index('link_index_quarantine_workspace_idx').on(t.workspaceId, t.quarantinedAt)],
)
/**
 * Page permission settings (PGS-321, PGS-322). A separate table rather than columns on
 * `workspace_pages`, which other lanes own: this lane never edits that shared table.
 */
export const pagePermissionSettings = table('page_permission_settings', {
  pageId: text('page_id')
    .primaryKey()
    .references(() => workspacePages.id),
  /** False once the page stops following its parent. */
  inheritPermissions: integer('inherit_permissions', { mode: 'boolean' }).notNull().default(true),
  linkState: text('link_state').$type<'off' | 'workspace' | 'anyone'>().notNull().default('off'),
  linkLevel: text('link_level').$type<'view' | 'comment'>().notNull().default('view'),
  linkAddress: text('link_address'),
  updatedAt: integer('updated_at').notNull(),
})
export type PagePermissionSettingsRow = typeof pagePermissionSettings.$inferSelect

/**
 * Direct share rows (PGS-320, PGS-322): one person's level on one page, which the share dialog
 * lists and an approved access request writes. Inherited rows are not stored here; they are read
 * from the parent chain, so a break copies nothing and a restore deletes nothing.
 */
/** The search index over shared content (spec 09 COL-122). Derived, per device, never synced. */
export const pageSearchIndex = table(
  'page_search_index',
  {
    pageId: text('page_id').notNull(),
    blockId: text('block_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    /** What the row came from: a block, a comment, or an attachment's extracted text. */
    kind: text('kind').$type<'block' | 'comment' | 'attachment'>().notNull(),
    text: text('text').notNull(),
    updatedAt: integer('updated_at').notNull(),
    /** Whether the row is the learner's own content or shared content (COL-120). */
    visibilityScope: text('visibility_scope')
      .$type<'shared' | 'mine'>()
      .notNull()
      .default('shared'),
    /** Set when the row is in the trash: searched only when the toggle includes it. */
    trashed: integer('trashed', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.pageId, t.blockId, t.kind] }),
    index('page_search_index_workspace_idx').on(t.workspaceId, t.pageId),
    index('page_search_index_scope_idx').on(t.workspaceId, t.visibilityScope, t.trashed),
  ],
)
export type PageSearchIndexRow = typeof pageSearchIndex.$inferSelect

/** When the index was last written, when the content last changed, and which shape it used. */
export const searchIndexState = table('search_index_state', {
  id: text('id').primaryKey(),
  indexVersion: integer('index_version').notNull().default(1),
  lastIndexedAt: integer('last_indexed_at'),
  lastContentChangeAt: integer('last_content_change_at'),
  lastError: text('last_error'),
})
export type SearchIndexStateRow = typeof searchIndexState.$inferSelect
export const pageGrantChanges = table('page_grant_changes', {
  id: text('id').primaryKey(),
  pageId: text('page_id').notNull(),
  principalId: text('principal_id').notNull(),
  actorId: text('actor_id').notNull(),
  kind: text('kind').$type<'extended' | 'ended'>().notNull(),
  oldEnd: integer('old_end'),
  newEnd: integer('new_end'),
  at: integer('at').notNull(),
})

export type PageGrantChangeRow = typeof pageGrantChanges.$inferSelect

export const pageSeenState = table(
  'page_seen_state',
  {
    pageId: text('page_id').notNull(),
    principalId: text('principal_id').notNull(),
    seenAt: integer('seen_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.pageId, t.principalId] })],
)

export type PageSeenStateRow = typeof pageSeenState.$inferSelect

export const pageBlockEdits = table(
  'page_block_edits',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id').notNull(),
    blockId: text('block_id').notNull(),
    principalId: text('principal_id').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [index('page_block_edits_page_idx').on(t.pageId, t.at)],
)

export type PageBlockEditRow = typeof pageBlockEdits.$inferSelect

export const pageShareGrants = table(
  'page_share_grants',
  {
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id, { onDelete: 'cascade' }),
    principalId: text('principal_id').notNull(),
    level: text('level').$type<'full' | 'edit' | 'comment' | 'view'>().notNull().default('view'),
    /**
     * The role this row gives (PRM-004). NULL on rows written before migration 504; those resolve
     * from `level` through `grantRoleForLevel`, so a pre-504 row and a fresh write agree.
     */
    role: text('role').$type<'admin' | 'editor' | 'commenter' | 'viewer'>(),
    /** 'page' applies to this page; 'tree' applies to it and its descendants (PRM-004). */
    scope: text('scope').$type<'page' | 'tree'>().notNull().default('page'),
    /** 'allow' or 'deny'; a deny at a scope beats every allow at the same scope (PRM-006). */
    effect: text('effect').$type<'allow' | 'deny'>().notNull().default('allow'),
    /** 'user' or 'group'. Only 'user' is written today; PRM-008 has no group table yet. */
    principalKind: text('principal_kind').$type<'user' | 'group'>().notNull().default('user'),
    /**
     * Absolute epoch ms, or null for a permanent grant. An expired row is ignored at read
     * (PRM-004 rule 6); a grant that ends on its own carries the epoch ms it ends at (COL-1170).
     */
    expiresAt: integer('expires_at'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.pageId, t.principalId] }),
    index('page_share_grants_principal_idx').on(t.principalId),
  ],
)
export type PageShareGrantRow = typeof pageShareGrants.$inferSelect
/**
 * The people a page workspace holds besides its owner (spec 11 PRM-004, PRM-006).
 *
 * A page workspace is a different table from a tenant `workspaces` row and had no members at all:
 * `workspace_members.workspace_id` references `workspaces.id`, so the only principal that could
 * reach a page was the install owner. Sharing a page therefore recorded a row in a dialog and
 * changed nothing, because there was nobody else to admit. This table is that missing membership:
 * one row per person in a page workspace, with the workspace-level role the resolver starts from.
 *
 * `principal_id` is an account actor id, the same id `workspace_members.actor_id` carries, so a
 * session resolves to exactly one principal in both worlds.
 */
export const pageWorkspaceMembers = table(
  'page_workspace_members',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id, { onDelete: 'cascade' }),
    principalId: text('principal_id').notNull(),
    /** The workspace role this person holds here. Ownership stays with the install owner. */
    role: text('role').$type<'admin' | 'editor' | 'commenter' | 'viewer'>().notNull(),
    /** 'active' seats; 'suspended' keeps the row and admits nobody. */
    state: text('state').$type<'active' | 'suspended'>().notNull().default('active'),
    addedAt: integer('added_at').notNull(),
    addedBy: text('added_by'),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.principalId] }),
    index('page_workspace_members_principal_idx').on(t.principalId),
  ],
)
export type PageWorkspaceMemberRow = typeof pageWorkspaceMembers.$inferSelect
/**
 * Agenda skips (spec 35, AGD-114): the soft agenda rows a learner hid for one agenda day (UTC day
 * key). The key changes at midnight, so a skip ends by itself. Device-local, not synced.
 */
export const agendaSkips = table(
  'agenda_skips',
  {
    dayKey: text('day_key').notNull(),
    kind: text('kind').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.dayKey, t.kind] })],
)
export type AgendaSkipRow = typeof agendaSkips.$inferSelect
/**
 * The stored quote of the day (spec 34, QTS-505): the quote id chosen for one day key, so adding,
 * deleting or syncing quotes mid-day cannot change the day's pick. Device-local, not synced: the
 * id is a local row id and a sync would hand another device an id it does not have.
 */
export const quoteOfDay = table('quote_of_day', {
  dayKey: text('day_key').primaryKey(),
  quoteId: integer('quote_id').notNull(),
  createdAt: integer('created_at').notNull(),
})
export type QuoteOfDayRow = typeof quoteOfDay.$inferSelect
// ─── Courses that depend on each other (lane L9, migration 112) ──────────────

/** A course requires another course, completed or passed (LMS-208). */
export const coursePrerequisites = table(
  'course_prerequisites',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    requiresCourseId: integer('requires_course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'restrict' }),
    condition: text('condition').$type<'completed' | 'passed'>().notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('course_prerequisites_pair_idx').on(t.courseId, t.requiresCourseId),
    index('course_prerequisites_requires_idx').on(t.requiresCourseId),
  ],
)
export type CoursePrerequisiteRow = typeof coursePrerequisites.$inferSelect

/** A learner who had access when a condition was raised keeps it, on record (LMS-209). */
export const coursePrerequisiteExceptions = table(
  'course_prerequisite_exceptions',
  {
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    grantedAt: integer('granted_at').notNull(),
    reason: text('reason').notNull(),
  },
  (t) => [primaryKey({ columns: [t.courseId, t.userId] })],
)

/** One row per notice kind per learner per course, so a notice is sent once (LMS-200, LMS-209). */
export const courseNoticesSent = table(
  'course_notices_sent',
  {
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    kind: text('kind').notNull(),
    sentAt: integer('sent_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.courseId, t.userId, t.kind] })],
)

// ─── Group invites, join requests and the waiting list (lane L9, migration 113) ─

/** An invite is stored as a digest only; the code is shown once at creation (SOC-1601). */
export const guildInvites = table(
  'guild_invites',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id')
      .notNull()
      .references(() => guilds.id, { onDelete: 'cascade' }),
    codeDigest: text('code_digest').notNull(),
    role: text('role').$type<'member' | 'officer'>().notNull(),
    maxUses: integer('max_uses').notNull(),
    usedCount: integer('used_count').notNull().default(0),
    expiresAt: integer('expires_at').notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
    revokedAt: integer('revoked_at'),
    revokedBy: text('revoked_by'),
    lastUsedAt: integer('last_used_at'),
  },
  (t) => [
    uniqueIndex('guild_invites_digest_idx').on(t.codeDigest),
    index('guild_invites_guild_idx').on(t.guildId),
  ],
)
export type GuildInviteRow = typeof guildInvites.$inferSelect

export const guildJoinRequests = table(
  'guild_join_requests',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id')
      .notNull()
      .references(() => guilds.id, { onDelete: 'cascade' }),
    alias: text('alias').notNull(),
    inviteId: text('invite_id').notNull(),
    role: text('role').$type<'member' | 'officer'>().notNull(),
    state: text('state')
      .$type<'pending' | 'approved' | 'declined' | 'expired'>()
      .notNull()
      .default('pending'),
    requestedAt: integer('requested_at').notNull(),
    decidedAt: integer('decided_at'),
    decidedBy: text('decided_by'),
    reason: text('reason'),
  },
  (t) => [index('guild_join_requests_guild_idx').on(t.guildId, t.state)],
)
export type GuildJoinRequestRow = typeof guildJoinRequests.$inferSelect

export const guildWaitlist = table(
  'guild_waitlist',
  {
    guildId: integer('guild_id')
      .notNull()
      .references(() => guilds.id, { onDelete: 'cascade' }),
    alias: text('alias').notNull(),
    joinedAt: integer('joined_at').notNull(),
    offeredAt: integer('offered_at'),
  },
  (t) => [primaryKey({ columns: [t.guildId, t.alias] })],
)

/** Study buddies (SOC-1001 to 1004). No card text, grade or note column exists here. */
export const buddyPairings = table(
  'buddy_pairings',
  {
    id: text('id').primaryKey(),
    courseId: text('course_id').notNull(),
    inviter: text('inviter').notNull(),
    invitee: text('invitee').notNull(),
    state: text('state').$type<'invited' | 'active' | 'ended'>().notNull().default('invited'),
    lastActiveAt: integer('last_active_at').notNull(),
    endedBy: text('ended_by'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('buddy_pairings_invitee_idx').on(t.invitee, t.state),
    index('buddy_pairings_inviter_idx').on(t.inviter, t.state),
  ],
)

export const buddyShare = table(
  'buddy_share',
  {
    pairingId: text('pairing_id')
      .notNull()
      .references(() => buddyPairings.id, { onDelete: 'cascade' }),
    alias: text('alias').notNull(),
    courseName: integer('course_name', { mode: 'boolean' }).notNull().default(true),
    daysStudied: integer('days_studied', { mode: 'boolean' }).notNull().default(true),
    itemsDone: integer('items_done', { mode: 'boolean' }).notNull().default(true),
    streak: integer('streak', { mode: 'boolean' }).notNull().default(true),
  },
  (t) => [primaryKey({ columns: [t.pairingId, t.alias] })],
)

export const buddyPeerChecks = table(
  'buddy_peer_checks',
  {
    id: text('id').primaryKey(),
    pairingId: text('pairing_id')
      .notNull()
      .references(() => buddyPairings.id, { onDelete: 'cascade' }),
    sender: text('sender').notNull(),
    body: text('body').notNull(),
    createdAt: integer('created_at').notNull(),
    verdict: text('verdict').$type<
      'looks_right' | 'missing_something' | 'unclear' | 'cannot_tell'
    >(),
    comment: text('comment'),
    closedAt: integer('closed_at'),
  },
  (t) => [index('buddy_checks_pairing_idx').on(t.pairingId, t.closedAt)],
)

export type BuddyPairingRow = typeof buddyPairings.$inferSelect
export type BuddyPeerCheckRow = typeof buddyPeerChecks.$inferSelect

/**
 * One row per merge of a backup or sync snapshot into this device. Counts only, never row
 * content. Device-local: it describes what happened on this device, so it is skipped by sync and
 * never leaves it.
 */
export const syncMergeReports = table('sync_merge_reports', {
  id: text('id').primaryKey(),
  at: integer('at').notNull(),
  /** restore-merge (file), cloud-pull, cloud-sync or local-session. */
  source: text('source').notNull(),
  ok: integer('ok', { mode: 'boolean' }).notNull(),
  tablesProcessed: integer('tables_processed').notNull().default(0),
  inserted: integer('inserted').notNull().default(0),
  updated: integer('updated').notNull().default(0),
  tombstoned: integer('tombstoned').notNull().default(0),
  rescheduledCards: integer('rescheduled_cards').notNull().default(0),
  /** The refusal or failure message when ok is false. Never row content. */
  error: text('error'),
  /**
   * Per-table breakdown of the merge (migration 217, HIS-049): inserted, updated, tombstoned
   * and conflict counts plus duration per table. JSON, counts only. NULL on rows from before
   * 217 and on refused merges.
   */
  details: text('details'),
})
export type SyncMergeReportRow = typeof syncMergeReports.$inferSelect

/**
 * One row per last-write-wins decision where two devices held different content for the same
 * record. Metadata only: the table, which side won, the differing column names (never values) and
 * both timestamps. Device-local (sync.ts SKIP_TABLES). Pruned to the newest 500.
 */
export const syncMergeConflicts = table('sync_merge_conflicts', {
  id: text('id').primaryKey(),
  reportId: text('report_id'),
  at: integer('at').notNull(),
  tableName: text('table_name').notNull(),
  winner: text('winner').notNull(),
  columns: text('columns', { mode: 'json' }).$type<string[]>().notNull(),
  incomingAt: text('incoming_at').notNull(),
  localAt: text('local_at').notNull(),
})
export type SyncMergeConflictRow = typeof syncMergeConflicts.$inferSelect

/**
 * One row per deletion the user may want back (spec 12-history-sync HIS-073). Type, title, time
 * and the trash entry when one exists; never content. Rows rotate out after 30 days to match
 * trash retention, so a row always points at something still restorable. Device-local (the sync
 * skip list is extended by the integrator).
 */
export const deletionLog = table('deletion_log', {
  id: text('id').primaryKey(),
  /** What was deleted: 'page', 'deck', 'note', 'canvas', ... */
  itemType: text('item_type').notNull(),
  /** The deleted row's id, as text. Lets a future restore action find the trash entry. */
  itemId: text('item_id').notNull(),
  /** The title only, never content (HIS-073 rule 6). */
  title: text('title').notNull(),
  deletedAt: integer('deleted_at').notNull(),
  /** The restorable trash entry when the delete was a trash move; null on a permanent delete. */
  trashEntryId: text('trash_entry_id'),
  /** True when nothing restorable was kept (HIS-073 rule 5). */
  permanent: integer('permanent', { mode: 'boolean' }).notNull().default(false),
})
export type DeletionLogRow = typeof deletionLog.$inferSelect

/**
 * The one-row device-local sync status record (migration 217; spec 12-history-sync HIS-033
 * status fields, HIS-049 diagnostics): when sync last tried and succeeded, the last classified
 * error, the key version in use and the last push's size and per-table row counts. Status is
 * device-local and never synced (HIS-033 rule 6), so one device's error does not alarm another.
 */
export const syncStatus = table('sync_status', {
  /** Singleton row: always 1. */
  id: integer('id').primaryKey(),
  lastAttemptAt: text('last_attempt_at'),
  lastAttemptAction: text('last_attempt_action'),
  lastSuccessAt: text('last_success_at'),
  lastErrorAt: text('last_error_at'),
  /** Classified machine-readable code (see classifySyncError), never a raw provider string. */
  lastErrorCode: text('last_error_code'),
  lastErrorMessage: text('last_error_message'),
  /** Key version in use; 1 while encryption is on, NULL when off. Rotation (HIS-048) bumps it. */
  keyVersion: integer('key_version'),
  encryptionEnabled: integer('encryption_enabled', { mode: 'boolean' }).notNull().default(false),
  provider: text('provider').notNull().default('none'),
  /** JSON array of { at, code, message }, newest first, capped at SYNC_ERROR_KEEP. */
  recentErrors: text('recent_errors').notNull().default('[]'),
  lastPushAt: text('last_push_at'),
  lastPushPayloadBytes: integer('last_push_payload_bytes'),
  /** JSON object mapping table name to rows sent on the last push. Counts only. */
  lastPushTables: text('last_push_tables'),
  updatedAt: text('updated_at').notNull().default(''),
})
export type SyncStatusRow = typeof syncStatus.$inferSelect

/**
 * One row per paired device (spec 26-local-sync DISC-031/DISC-034): the pair's identity, the
 * peer's display name, an opaque reference to the pair key in platform key storage (never the
 * key itself), a local-only alias, and pairing/sync/revocation times. Device-local: never
 * synced, never in backups (rule 3). A row with revoked_at set is inert (rule 5).
 */
export const trustedPeers = table(
  'trusted_peers',
  {
    pairId: text('pair_id').primaryKey(),
    /** The peer's stable device id; renames never change it (DISC-034 rule 2). */
    deviceId: text('device_id').notNull(),
    displayName: text('display_name').notNull(),
    /** Opaque reference into platform key storage. Null after revocation (DISC-035 rule 1). */
    keyRef: text('key_ref'),
    /** Local-only alias; never sent to the peer (DISC-034 rule 4). */
    alias: text('alias'),
    pairedAt: integer('paired_at').notNull(),
    lastSyncAt: integer('last_sync_at'),
    revokedAt: integer('revoked_at'),
    /**
     * How this peer syncs: manual, on meeting, or scheduled (LSYN-026, migration
     * 423). Defaults to manual and an unrecognised stored value resolves to
     * manual, so a corrupt row can never start a session on its own.
     */
    syncMode: text('sync_mode').$type<SyncMode>().notNull().default('manual'),
  },
  (t) => [uniqueIndex('trusted_peers_device_uq').on(t.deviceId)],
)
export type TrustedPeerRow = typeof trustedPeers.$inferSelect
// ─── Automations, webhooks and API keys (lane L7, migrations 100-102) ────────
// All of these are device-local (sync.ts SKIP_TABLES): rules and runs belong to the
// server that runs them, and secrets and key hashes must never travel in a sync bundle.

/** One automation rule (AUE-001): one trigger, conditions, ordered actions, an owner. */
/**
 * Automation runs the plan's monthly quota refused (AUE-009 rules 5 to 7). A drop is not a run: the
 * quota counts run rows (rule 8), so a refused run that wrote one would count itself. The row keeps
 * what was dropped and why, and gives "tell the owner once per period" something to count.
 */
export const automationRunDrops = table(
  'automation_run_drops',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    ruleId: text('rule_id').notNull(),
    runKey: text('run_key').notNull(),
    /** The meter window the drop belongs to, ISO start of the calendar month. */
    periodStart: text('period_start').notNull(),
    /** Why it was dropped, in the vocabulary the banner reads. */
    reason: text('reason').$type<'plan_quota'>().notNull(),
    /** Which refusal: over the cap, or a cap the plan's limit table could not give. */
    code: text('code').$type<'over_cap' | 'limit_unreadable'>().notNull().default('over_cap'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('automation_run_drops_workspace_idx').on(t.workspaceId, t.periodStart),
    uniqueIndex('automation_run_drops_key_idx').on(t.runKey),
  ],
)
export type AutomationRunDropRow = typeof automationRunDrops.$inferSelect

export const automationRules = table(
  'automation_rules',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    ownerId: text('owner_id').notNull(),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    enabled: integer('enabled', { mode: 'boolean' }).notNull(),
    pausedReason: text('paused_reason'),
    autoPause: integer('auto_pause', { mode: 'boolean' }).notNull().default(true),
    /** Trigger kind, copied out of the JSON so the dispatcher can index on it. */
    triggerKind: text('trigger_kind').notNull(),
    /** Event name for event triggers, empty otherwise. Indexed with the kind. */
    triggerEvent: text('trigger_event').notNull().default(''),
    trigger: text('trigger', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    conditions: text('conditions', { mode: 'json' }).$type<Record<string, unknown>[]>().notNull(),
    actions: text('actions', { mode: 'json' }).$type<Record<string, unknown>[]>().notNull(),
    /** Last schedule slot handled, so an outage yields one catch-up fire (AUE-002 rule 5). */
    lastSlotAt: integer('last_slot_at'),
    /** Which template made this rule, for explanation only (AUA-003 rule 8). Null when authored. */
    templateId: text('template_id'),
    templateVersion: integer('template_version'),
    /** When a person last re-armed the rule; older failed runs no longer count (AFN-002 rule 3). */
    streakResetAt: integer('streak_reset_at'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (t) => [
    index('automation_rules_workspace_idx').on(t.workspaceId, t.deletedAt),
    index('automation_rules_trigger_idx').on(t.triggerKind, t.triggerEvent, t.enabled),
  ],
)
export type AutomationRuleRow = typeof automationRules.$inferSelect

/**
 * A date watcher fire that happened (ADT-001). The key (rule, response, day) makes a fire
 * once-only per response per date; an edited date is a different day, so it re-arms.
 */
export const automationDateFires = table(
  'automation_date_fires',
  {
    ruleId: text('rule_id').notNull(),
    responseId: text('response_id').notNull(),
    day: text('day').notNull(),
    firedAt: integer('fired_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.ruleId, t.responseId, t.day] })],
)

/** One run of one rule. `run_key` is unique, so a replayed event cannot run twice. */
export const automationRuns = table(
  'automation_runs',
  {
    id: text('id').primaryKey(),
    ruleId: text('rule_id')
      .notNull()
      .references(() => automationRules.id),
    workspaceId: text('workspace_id').notNull(),
    runKey: text('run_key').notNull(),
    sourceId: text('source_id').notNull(),
    status: text('status').notNull(),
    /** 'live' for a triggered run, 'backfill' for a one-time history run (ARH-001 rule 3). */
    kind: text('kind').notNull().default('live'),
    depth: integer('depth').notNull().default(0),
    attempt: integer('attempt').notNull().default(1),
    nextAttemptAt: integer('next_attempt_at'),
    steps: text('steps', { mode: 'json' }).$type<Record<string, unknown>[]>().notNull(),
    /** The rendered actions, kept so a retry replays exactly what was planned. Local only. */
    plan: text('plan', { mode: 'json' }).$type<Record<string, unknown>[]>().notNull().default([]),
    error: text('error'),
    startedAt: integer('started_at').notNull(),
    finishedAt: integer('finished_at'),
  },
  (t) => [
    uniqueIndex('automation_runs_key_idx').on(t.runKey),
    index('automation_runs_rule_idx').on(t.ruleId, t.startedAt),
    index('automation_runs_retry_idx').on(t.status, t.nextAttemptAt),
  ],
)
export type AutomationRunRow = typeof automationRuns.$inferSelect

/**
 * A notice to a rule's owner (AFN-001): the rule keeps failing, or the engine paused it.
 * One per rule, kind and failing streak (unique index), carrying an error CLASS and the
 * action type, never a response body or an action payload.
 */
export const automationNotices = table(
  'automation_notices',
  {
    id: text('id').primaryKey(),
    ruleId: text('rule_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    ownerId: text('owner_id').notNull(),
    /** 'failing' at the notice threshold, 'paused' when the engine pauses the rule. */
    kind: text('kind').$type<'failing' | 'paused'>().notNull(),
    streakKey: text('streak_key').notNull(),
    errorClass: text('error_class').notNull(),
    actionType: text('action_type').notNull(),
    failures: integer('failures').notNull(),
    createdAt: integer('created_at').notNull(),
    dismissedAt: integer('dismissed_at'),
  },
  (t) => [
    uniqueIndex('automation_notices_streak_idx').on(t.ruleId, t.kind, t.streakKey),
    index('automation_notices_owner_idx').on(t.ownerId, t.dismissedAt),
  ],
)
export type AutomationNoticeRow = typeof automationNotices.$inferSelect

/** A workspace export bundle (15.84). The zip lives in `bytesB64` until the download expires. */
export const exportBundles = table(
  'export_bundles',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    createdBy: text('created_by').notNull(),
    kind: text('kind').$type<'manual' | 'scheduled'>().notNull(),
    createdAt: integer('created_at').notNull(),
    expiresAt: integer('expires_at').notNull(),
    expiredAt: integer('expired_at'),
    pinned: integer('pinned', { mode: 'boolean' }).notNull().default(false),
    sizeBytes: integer('size_bytes').notNull(),
    manifest: text('manifest', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    bytesB64: text('bytes_b64'),
  },
  (t) => [index('export_bundles_workspace_idx').on(t.workspaceId, t.createdAt)],
)
export type ExportBundleRow = typeof exportBundles.$inferSelect

/** The one schedule of a workspace's full export (15.84 SCX-001). */
export const exportSchedules = table('export_schedules', {
  workspaceId: text('workspace_id').primaryKey(),
  cadence: text('cadence').$type<'weekly' | 'monthly'>().notNull(),
  weekday: integer('weekday'),
  dayOfMonth: integer('day_of_month'),
  hour: integer('hour').notNull(),
  timeZone: text('time_zone').notNull(),
  enabled: integer('enabled', { mode: 'boolean' }).notNull(),
  armedAt: integer('armed_at').notNull(),
  lastSlotAt: integer('last_slot_at'),
  consecutiveFailedRuns: integer('consecutive_failed_runs').notNull().default(0),
  pausedReason: text('paused_reason'),
  createdBy: text('created_by').notNull(),
  updatedAt: integer('updated_at').notNull(),
})
export type ExportScheduleRow = typeof exportSchedules.$inferSelect

/** One handled slot of a schedule: ok with its bundle, or failed with a reason class. */
export const exportScheduleRuns = table(
  'export_schedule_runs',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    slotAt: integer('slot_at').notNull(),
    ranAt: integer('ran_at').notNull(),
    status: text('status').$type<'ok' | 'failed'>().notNull(),
    attempts: integer('attempts').notNull(),
    bundleId: text('bundle_id'),
    reasonClass: text('reason_class'),
  },
  (t) => [index('export_schedule_runs_ws_idx').on(t.workspaceId, t.slotAt)],
)
export type ExportScheduleRunRow = typeof exportScheduleRuns.$inferSelect
/**
 * An in-app message from a rule's `send_notification` step. Kept until the owner dismisses
 * it. Title and body are the rendered text the author wrote, capped before they are stored.
 */
export const automationMessages = table(
  'automation_messages',
  {
    id: text('id').primaryKey(),
    ruleId: text('rule_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    ownerId: text('owner_id').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    createdAt: integer('created_at').notNull(),
    dismissedAt: integer('dismissed_at'),
  },
  (t) => [
    index('automation_messages_owner_idx').on(t.ownerId, t.dismissedAt),
    index('automation_messages_rule_idx').on(t.ruleId, t.createdAt),
  ],
)
export type AutomationMessageRow = typeof automationMessages.$inferSelect

/** Pull-side event stream (WHK-005): every webhook-visible event, with a retention window. */
export const hubEvents = table(
  'hub_events',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    type: text('type').notNull(),
    data: text('data', { mode: 'json' }).$type<unknown>().notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('hub_events_workspace_idx').on(t.workspaceId, t.createdAt, t.id)],
)
export type HubEventRow = typeof hubEvents.$inferSelect

/** A webhook endpoint (WHK-001). Secrets are sealed; no read path returns them. */
export const webhookEndpoints = table(
  'webhook_endpoints',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    url: text('url').notNull(),
    secretEnc: text('secret_enc').notNull(),
    secretPrevEnc: text('secret_prev_enc'),
    secretPrevExpiresAt: integer('secret_prev_expires_at'),
    events: text('events', { mode: 'json' }).$type<string[]>().notNull(),
    enabled: integer('enabled', { mode: 'boolean' }).notNull(),
    allowLoopback: integer('allow_loopback', { mode: 'boolean' }).notNull().default(false),
    failureCount: integer('failure_count').notNull().default(0),
    failingSince: integer('failing_since'),
    failureThreshold: integer('failure_threshold'),
    disabledAt: integer('disabled_at'),
    disabledReason: text('disabled_reason'),
    lastDeliveryAt: integer('last_delivery_at'),
    lastFailureReason: text('last_failure_reason'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('webhook_endpoints_workspace_idx').on(t.workspaceId)],
)
export type WebhookEndpointRow = typeof webhookEndpoints.$inferSelect

/** One attempt at delivering one event to one endpoint (WHK-003). */
export const webhookDeliveries = table(
  'webhook_deliveries',
  {
    id: text('id').primaryKey(),
    endpointId: text('endpoint_id')
      .notNull()
      .references(() => webhookEndpoints.id),
    eventId: text('event_id').notNull(),
    deliveryKey: text('delivery_key').notNull(),
    attempt: integer('attempt').notNull(),
    status: text('status').notNull(),
    responseStatus: integer('response_status'),
    durationMs: integer('duration_ms'),
    isTest: integer('is_test', { mode: 'boolean' }).notNull().default(false),
    nextAttemptAt: integer('next_attempt_at'),
    body: text('body'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('webhook_deliveries_endpoint_idx').on(t.endpointId, t.createdAt),
    index('webhook_deliveries_retry_idx').on(t.status, t.nextAttemptAt),
  ],
)
export type WebhookDeliveryRow = typeof webhookDeliveries.$inferSelect

/** A per-install random key that seals webhook secrets at rest. Never synced. */
export const installSecrets = table('install_secrets', {
  name: text('name').primaryKey(),
  value: text('value').notNull(),
  createdAt: integer('created_at').notNull(),
})

/** A workspace API key (PAPI-002). Only a prefix and a hash are stored. */
export const apiKeys = table(
  'api_keys',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    principalId: text('principal_id').notNull(),
    label: text('label').notNull(),
    prefix: text('prefix').notNull(),
    hash: text('hash').notNull(),
    scopes: text('scopes', { mode: 'json' }).$type<string[]>().notNull(),
    expiresAt: integer('expires_at'),
    lastUsedAt: integer('last_used_at'),
    lastUsedRoute: text('last_used_route'),
    createdAt: integer('created_at').notNull(),
    revokedAt: integer('revoked_at'),
  },
  (t) => [
    uniqueIndex('api_keys_prefix_idx').on(t.prefix),
    index('api_keys_workspace_idx').on(t.workspaceId, t.revokedAt),
  ],
)
export type ApiKeyRow = typeof apiKeys.$inferSelect
/** Streak pauses (migration 080). Whole day keys, inclusive; `habitId` null covers every streak. */
export const streakPauses = table(
  'streak_pauses',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    habitId: integer('habit_id'),
    startDate: text('start_date').notNull(),
    endDate: text('end_date').notNull(),
    createdDate: text('created_date').notNull(),
    createdAt: integer('created_at').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (t) => [index('streak_pauses_range_idx').on(t.deletedAt, t.startDate, t.endDate)],
)
export type StreakPauseRow = typeof streakPauses.$inferSelect

/** Subscribed calendar feeds (migration 081). `url` may hold a secret; show `urlDisplay`. */
export const calendarFeeds = table(
  'calendar_feeds',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    url: text('url').notNull(),
    urlDisplay: text('url_display').notNull(),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
    lastOkAt: text('last_ok_at'),
    lastError: text('last_error'),
    failCount: integer('fail_count').notNull().default(0),
    lastAttemptAt: text('last_attempt_at'),
    createdAt: integer('created_at').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (t) => [index('calendar_feeds_active_idx').on(t.deletedAt, t.enabled)],
)
export type CalendarFeedRow = typeof calendarFeeds.$inferSelect
// ─── Mental rotation attempts (spec 45, migration 130) ──────────────────────

/** One answered mental rotation trial. Append only and device-local (sync.ts SKIP_TABLES). */
export const spatialAttempts = table(
  'spatial_attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    trialId: text('trial_id').notNull(),
    userResponseCongruent: integer('user_response_congruent', { mode: 'boolean' }).notNull(),
    isCorrect: integer('is_correct', { mode: 'boolean' }).notNull(),
    reactionTimeMs: integer('reaction_time_ms').notNull(),
    angularDisparityDeg: integer('angular_disparity_deg').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('spatial_attempts_created_idx').on(t.createdAt)],
)
export type SpatialAttemptRow = typeof spatialAttempts.$inferSelect

// ─── Dual coding sketches (spec 45, migration 131) ──────────────────────────

/** The drawing saved with a dual coded card. Device-local (sync.ts SKIP_TABLES). */
export const dualCodingSketches = table(
  'dual_coding_sketches',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardId: integer('card_id'),
    concept: text('concept').notNull(),
    elements: text('elements', { mode: 'json' }).$type<unknown[]>().notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('dual_coding_sketches_card_idx').on(t.cardId)],
)
export type DualCodingSketchRow = typeof dualCodingSketches.$inferSelect

// ─── Page learning plans (spec 05 KNW-204 to KNW-206, migrations 084-085) ───

/** One plan per target page, holding the accepted learning path steps and its lock. */
export const pageLearningPlans = table(
  'page_learning_plans',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    targetPageId: text('target_page_id').notNull(),
    locked: integer('locked', { mode: 'boolean' }).notNull().default(false),
    lockReason: text('lock_reason'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [uniqueIndex('page_learning_plans_target_idx').on(t.workspaceId, t.targetPageId)],
)
export type PageLearningPlanRow = typeof pageLearningPlans.$inferSelect

/** One step of a page learning plan: a concept at a position, unique per plan. */
export const pageLearningPlanItems = table(
  'page_learning_plan_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    planId: text('plan_id')
      .notNull()
      .references(() => pageLearningPlans.id, { onDelete: 'cascade' }),
    conceptId: text('concept_id').notNull(),
    position: integer('position').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('page_learning_plan_items_unique_idx').on(t.planId, t.conceptId)],
)
export type PageLearningPlanItemRow = typeof pageLearningPlanItems.$inferSelect

/** Page slugs and the redirects a rename leaves behind (spec 04, migration 086). */
export const pageSlugs = table(
  'page_slugs',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    slug: text('slug').notNull(),
    createdAt: integer('created_at').notNull(),
    retiredAt: integer('retired_at'),
  },
  (t) => [
    uniqueIndex('page_slugs_workspace_slug_idx').on(t.workspaceId, t.slug),
    index('page_slugs_page_idx').on(t.pageId),
  ],
)
export type PageSlugRow = typeof pageSlugs.$inferSelect

/** One change a page went through (spec 04, migration 087). */
export const pageAuditLog = table(
  'page_audit_log',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    actorId: text('actor_id').notNull().default('local'),
    action: text('action').notNull(),
    detail: text('detail'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('page_audit_log_page_idx').on(t.pageId, t.createdAt),
    index('page_audit_log_workspace_idx').on(t.workspaceId, t.createdAt),
  ],
)
export type PageAuditLogRow = typeof pageAuditLog.$inferSelect

/** A link's type and context line (spec 05, migration 098), kept apart from the rebuildable index. */
export const pageLinkAnnotations = table(
  'page_link_annotations',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    sourceBlockId: text('source_block_id').notNull(),
    occurrence: integer('occurrence').notNull(),
    targetPageId: text('target_page_id'),
    type: text('type').notNull().default('related'),
    context: text('context'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('page_link_annotations_link_idx').on(t.pageId, t.sourceBlockId, t.occurrence),
    index('page_link_annotations_workspace_idx').on(t.workspaceId),
    index('page_link_annotations_target_idx').on(t.targetPageId),
  ],
)
export type PageLinkAnnotationRow = typeof pageLinkAnnotations.$inferSelect

/** One backup schedule per workspace (spec 04, migration 099). */
export const backupSchedules = table('backup_schedules', {
  workspaceId: text('workspace_id').primaryKey(),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(false),
  frequency: text('frequency').notNull().default('weekly'),
  hour: integer('hour').notNull().default(3),
  keep: integer('keep').notNull().default(7),
  destination: text('destination').notNull().default(''),
  lastRunAt: integer('last_run_at'),
  nextRunAt: integer('next_run_at'),
  lastBytes: integer('last_bytes'),
  lastVerify: text('last_verify'),
  snoozedUntil: integer('snoozed_until'),
  restoredAt: integer('restored_at'),
  updatedAt: integer('updated_at').notNull(),
})
export type BackupScheduleRow = typeof backupSchedules.$inferSelect

/** Saved page templates (spec 04 PGS-006): a body with variables, per workspace unless built in. */
export const pageTemplates = table('page_templates', {
  id: text('id').primaryKey(),
  workspaceId: text('workspace_id').notNull(),
  title: text('title').notNull(),
  category: text('category').notNull().default('general'),
  body: text('body').notNull(),
  variables: text('variables', { mode: 'json' })
    .$type<
      { name: string; type: string; default?: string; prompt?: string; required?: boolean }[]
    >()
    .notNull(),
  version: integer('version').notNull().default(1),
  builtIn: integer('built_in', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})
export type PageTemplateRow = typeof pageTemplates.$inferSelect
/**
 * Previous bodies of a saved page template (spec 04 PGS-264). Saving an edit stores the body it
 * replaced here, keyed by the version that body had, and the row is pruned after 30 days. The live
 * template row is always the newest version, so this table only holds history.
 */
export const pageTemplateVersions = table(
  'page_template_versions',
  {
    templateId: text('template_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    version: integer('version').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    variables: text('variables', { mode: 'json' })
      .$type<
        { name: string; type: string; default?: string; prompt?: string; required?: boolean }[]
      >()
      .notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.templateId, t.version] }),
    index('page_template_versions_workspace_idx').on(t.workspaceId, t.createdAt),
  ],
)
export type PageTemplateVersionRow = typeof pageTemplateVersions.$inferSelect
/** Favorites (spec 04 PGS-089, PGS-270, migration 284): pages an actor pinned, in their order. */
export const navPins = table(
  'nav_pins',
  {
    workspaceId: text('workspace_id').notNull(),
    actorId: text('actor_id').notNull(),
    pageId: text('page_id').notNull(),
    position: integer('position').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.actorId, t.pageId] }),
    index('nav_pins_actor_idx').on(t.workspaceId, t.actorId, t.position),
  ],
)
export type NavPinRow = typeof navPins.$inferSelect
/** The last template applied to a page, for tracing a bad apply (spec 04 PGS-262, migration 285). */
export const pageTemplateApplications = table('page_template_applications', {
  pageId: text('page_id').primaryKey(),
  workspaceId: text('workspace_id').notNull(),
  templateId: text('template_id').notNull(),
  templateVersion: integer('template_version').notNull(),
  mode: text('mode').$type<'insert' | 'replace'>().notNull(),
  appliedAt: integer('applied_at').notNull(),
})
export type PageTemplateApplicationRow = typeof pageTemplateApplications.$inferSelect
// ─── Session regions (spec 11.31, migration 092) ────────────────────────────

/**
 * The coarse region a session last ran in (PRM-352 rule 1). One row per session, so a change is
 * judged against the previous label rather than against a history nobody needs. The point is kept
 * only to judge distance, and the row is dropped after thirty days (rule 5).
 */
export const sessionRegions = table('session_regions', {
  sessionId: text('session_id').primaryKey(),
  region: text('region').notNull(),
  lat: real('lat').notNull(),
  lon: real('lon').notNull(),
  seenAt: text('seen_at').notNull(),
  confirmedAt: text('confirmed_at'),
})
export type SessionRegionRow = typeof sessionRegions.$inferSelect

/**
 * One region check (PRM-352 rules 2 to 4). It stays pending until the person answers, and the answer
 * is what decides whether the session continues or ends suspicious.
 */
export const sessionRegionChallenges = table(
  'session_region_challenges',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    /** 'new_region' | 'impossible_travel'. */
    reason: text('reason').notNull(),
    fromRegion: text('from_region'),
    toRegion: text('to_region').notNull(),
    /** 'pending' | 'confirmed' | 'failed' | 'expired'. */
    state: text('state').notNull(),
    createdAt: text('created_at').notNull(),
    resolvedAt: text('resolved_at'),
  },
  (t) => [index('session_region_challenges_session_idx').on(t.sessionId, t.createdAt)],
)
export type SessionRegionChallengeRow = typeof sessionRegionChallenges.$inferSelect

// ─── Vault health marks (spec 27.129, migration 093) ────────────────────────

/**
 * A group of items sharing a secret that the person accepted (ENC-1229 rule 5). The row holds the
 * item ids and the group key and never a value, a hash or a hint of one.
 */
export const vaultHealthMarks = table(
  'vault_health_marks',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    /** The sorted item ids joined with a bar, which is also the key the check compares. */
    groupKey: text('group_key').notNull(),
    itemIds: text('item_ids', { mode: 'json' }).$type<string[]>().notNull(),
    acceptedAt: text('accepted_at').notNull(),
  },
  (t) => [index('vault_health_marks_ws_idx').on(t.workspaceId, t.groupKey)],
)
export type VaultHealthMarkRow = typeof vaultHealthMarks.$inferSelect

// ─── Sessions (spec 11.31, migration 088) ───────────────────────────────────

/**
 * One signed-in session (PRM-350, PRM-353, PRM-354, PRM-356). Device-local
 * (sync.ts SKIP_TABLES): a session id is meaningful on the device that holds it,
 * and merging another device's row would resurrect an ended session.
 */
export const userSessions = table(
  'user_sessions',
  {
    id: text('id').primaryKey(),
    actorId: text('actor_id').notNull(),
    /** 'browser' | 'mobile' (PRM-350 rule 2). */
    kind: text('kind').$type<'browser' | 'mobile'>().notNull(),
    /** What the person recognizes in the list: "Chrome on Windows". */
    deviceLabel: text('device_label').notNull(),
    /** Coarse region only, never a full address (PRM-352 rule 1). */
    region: text('region'),
    createdAt: text('created_at').notNull(),
    lastSeenAt: text('last_seen_at').notNull(),
    /** First sign-in plus the absolute lifetime; it never moves (PRM-350 rule 1). */
    absoluteExpiresAt: text('absolute_expires_at').notNull(),
    revokedAt: text('revoked_at'),
    /** 'ended' | 'all_others' | 'membership_removed' | 'suspicious' (PRM-354, PRM-355). */
    revokedReason: text('revoked_reason'),
    /** The workspace name shown when a removal ended the session (PRM-355 rule 2). */
    revokedNote: text('revoked_note'),
    /** The workspace the session started in, when one was known (PRM-355 rule 3). */
    workspaceId: text('workspace_id'),
    /** Staying signed in (PRM-356): stored, not a cookie flag. */
    persistent: integer('persistent', { mode: 'boolean' }).notNull().default(false),
    /**
     * SHA-256 of the session token (migration 187, lane L5). The token itself is shown once to the
     * client and never stored. Null on rows made before sign-in existed: those can never
     * authenticate a request, they only populate the list.
     */
    tokenHash: text('token_hash'),
  },
  (t) => [
    index('user_sessions_actor_seen_idx').on(t.actorId, t.lastSeenAt),
    index('user_sessions_actor_idx').on(t.actorId),
    uniqueIndex('user_sessions_token_hash_uq').on(t.tokenHash),
  ],
)
export type UserSessionRow = typeof userSessions.$inferSelect

// ─── Upload quarantine (spec 11.55, migration 089) ──────────────────────────

/**
 * The scan state of one uploaded file (PRM-590 to PRM-593). Every upload starts pending and only
 * a clean result lets it be served; the transitions array is the recorded history.
 */
export const fileScanStates = table(
  'file_scan_states',
  {
    fileId: text('file_id').primaryKey(),
    workspaceId: text('workspace_id'),
    /** 'pending' | 'clean' | 'blocked' | 'unscannable'. */
    state: text('state').$type<'pending' | 'clean' | 'blocked' | 'unscannable'>().notNull(),
    queuedAt: text('queued_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    /** Oldest first: the queue entry, then each result (PRM-590 rule 7). */
    transitions: text('transitions', { mode: 'json' }).$type<unknown[]>().notNull(),
    reason: text('reason'),
  },
  (t) => [
    index('file_scan_states_state_idx').on(t.state, t.queuedAt),
    index('file_scan_states_ws_idx').on(t.workspaceId),
  ],
)
export type FileScanStateRow = typeof fileScanStates.$inferSelect

// ─── Step-up proofs (spec 11.31, migration 090) ─────────────────────────────

/**
 * One fresh proof for a sensitive action (PRM-351). A proof stands five minutes and only for the
 * action it was given for, so the row carries the action rather than a boolean on the session.
 */
export const stepUpProofs = table(
  'step_up_proofs',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    action: text('action').notNull(),
    /** 'password' | 'passkey' | 'second-factor'. */
    method: text('method').notNull(),
    at: text('at').notNull(),
  },
  (t) => [index('step_up_proofs_session_idx').on(t.sessionId, t.at)],
)
export type StepUpProofRow = typeof stepUpProofs.$inferSelect

/**
 * One failed proof attempt (PRM-351 rule 3). Three inside ten minutes lock the action for thirty
 * minutes; the session stays signed in.
 */
export const stepUpFailures = table(
  'step_up_failures',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    action: text('action').notNull(),
    at: text('at').notNull(),
  },
  (t) => [index('step_up_failures_session_idx').on(t.sessionId, t.action, t.at)],
)
export type StepUpFailureRow = typeof stepUpFailures.$inferSelect
/** Officer mutes (SOC-1803). A mute stops posting, never reading, and ends at `endsAt`. */
export const guildMutes = table(
  'guild_mutes',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id')
      .notNull()
      .references(() => guilds.id, { onDelete: 'cascade' }),
    alias: text('alias').notNull(),
    mutedBy: text('muted_by').notNull(),
    period: text('period').$type<'1h' | '1d' | '7d'>().notNull(),
    startsAt: integer('starts_at').notNull(),
    endsAt: integer('ends_at').notNull(),
  },
  (t) => [index('guild_mutes_guild_idx').on(t.guildId, t.alias)],
)

/** Moderation log: alias, action, period and time. No message text, and never rewritten. */
export const guildModLog = table(
  'guild_mod_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    guildId: integer('guild_id')
      .notNull()
      .references(() => guilds.id, { onDelete: 'cascade' }),
    actor: text('actor').notNull(),
    action: text('action').notNull(),
    target: text('target'),
    period: text('period'),
    at: integer('at').notNull(),
  },
  (t) => [index('guild_mod_log_guild_idx').on(t.guildId, t.at)],
)

/** A deck shared to a guild (SOC-1201). The snapshot holds card text only, never notes or history. */
export const sharedDecks = table(
  'shared_decks',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id')
      .notNull()
      .references(() => guilds.id, { onDelete: 'cascade' }),
    sourceDeckId: integer('source_deck_id'),
    ownerAlias: text('owner_alias').notNull(),
    title: text('title').notNull(),
    version: integer('version').notNull().default(1),
    snapshot: text('snapshot', { mode: 'json' })
      .$type<{ id: string; front: string; back: string }[]>()
      .notNull(),
    commentsEnabled: integer('comments_enabled', { mode: 'boolean' }).notNull().default(false),
    sharedAt: integer('shared_at').notNull(),
    removedAt: integer('removed_at'),
  },
  (t) => [index('shared_decks_guild_idx').on(t.guildId, t.removedAt)],
)

/** A member's own deck copy of a share. Their answers and schedule stay in their own deck. */
export const sharedDeckCopies = table(
  'shared_deck_copies',
  {
    shareId: text('share_id')
      .notNull()
      .references(() => sharedDecks.id, { onDelete: 'cascade' }),
    alias: text('alias').notNull(),
    copyDeckId: integer('copy_deck_id').notNull(),
    version: integer('version').notNull(),
    copiedAt: integer('copied_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.shareId, t.alias] })],
)

/** Share, update and removal log with counts only, no card text. */
export const sharedDeckLog = table(
  'shared_deck_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    shareId: text('share_id').notNull(),
    guildId: integer('guild_id').notNull(),
    actor: text('actor').notNull(),
    action: text('action').notNull(),
    added: integer('added'),
    changed: integer('changed'),
    removed: integer('removed'),
    at: integer('at').notNull(),
  },
  (t) => [index('shared_deck_log_share_idx').on(t.shareId, t.at)],
)

/** Tutor profile (SOC-1101). No price, rating or rank column exists, on purpose. */
export const tutorProfiles = table('tutor_profiles', {
  alias: text('alias').primaryKey(),
  zone: text('zone').notNull().default('UTC'),
  paused: integer('paused', { mode: 'boolean' }).notNull().default(false),
  courses: text('courses', { mode: 'json' }).$type<string[]>().notNull().default([]),
  taughtBefore: text('taught_before', { mode: 'json' }).$type<string[]>().notNull().default([]),
  updatedAt: integer('updated_at').notNull(),
})

export const tutorWindows = table(
  'tutor_windows',
  {
    id: text('id').primaryKey(),
    alias: text('alias')
      .notNull()
      .references(() => tutorProfiles.alias, { onDelete: 'cascade' }),
    weekday: integer('weekday').notNull(),
    startMin: integer('start_min').notNull(),
    endMin: integer('end_min').notNull(),
  },
  (t) => [index('tutor_windows_alias_idx').on(t.alias)],
)

export const tutorDeclines = table(
  'tutor_declines',
  {
    tutor: text('tutor').notNull(),
    learner: text('learner').notNull(),
    count: integer('count').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.tutor, t.learner] })],
)

/** Tutor safeguarding checks (SOC-1501). One row per check, with an optional expiry. */
export const tutorChecks = table(
  'tutor_checks',
  {
    alias: text('alias').notNull(),
    checkName: text('check_name').notNull(),
    completedAt: integer('completed_at').notNull(),
    expiresAt: integer('expires_at'),
  },
  (t) => [primaryKey({ columns: [t.alias, t.checkName] })],
)

/** A safeguarding report filed from a session (SOC-1505). It never names its reporter to others. */
export const safeguardingReports = table(
  'safeguarding_reports',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    reporter: text('reporter').notNull(),
    accounts: text('accounts', { mode: 'json' }).$type<string[]>().notNull().default([]),
    includeText: integer('include_text', { mode: 'boolean' }).notNull().default(false),
    filedAt: integer('filed_at').notNull(),
    reviewer: text('reviewer'),
    retentionUntil: integer('retention_until').notNull(),
    resolvedAt: integer('resolved_at'),
    resolution: text('resolution'),
  },
  (t) => [index('safeguarding_reports_open_idx').on(t.resolvedAt, t.filedAt)],
)

/** A guardian link showing dates, durations, subject and outcome only (SOC-1504). */
export const guardianLinks = table(
  'guardian_links',
  {
    id: text('id').primaryKey(),
    learner: text('learner').notNull(),
    scope: text('scope').notNull().default('dates_and_durations'),
    createdAt: integer('created_at').notNull(),
    revokedAt: integer('revoked_at'),
  },
  (t) => [index('guardian_links_learner_idx').on(t.learner)],
)

/** A tutoring session record (SOC-1104). Notes are shown to the other side only when shared. */
export const tutorSessions = table(
  'tutor_sessions',
  {
    id: text('id').primaryKey(),
    tutor: text('tutor').notNull(),
    learner: text('learner').notNull(),
    course: text('course').notNull(),
    topic: text('topic'),
    startsAt: integer('starts_at').notNull(),
    endsAt: integer('ends_at').notNull(),
    noteTutor: text('note_tutor'),
    noteLearner: text('note_learner'),
    sharedTutor: integer('shared_tutor', { mode: 'boolean' }).notNull().default(false),
    sharedLearner: integer('shared_learner', { mode: 'boolean' }).notNull().default(false),
    markedMissedBy: text('marked_missed_by'),
    confirmedBy: text('confirmed_by', { mode: 'json' }).$type<string[]>().notNull().default([]),
    endedBy: text('ended_by'),
    endedForSafeguarding: integer('ended_for_safeguarding', { mode: 'boolean' })
      .notNull()
      .default(false),
    /** A stop by the tutor marks the future session cancelled, with no penalty attached. */
    cancelledBy: text('cancelled_by'),
    cancelledAt: integer('cancelled_at'),
    /**
     * Each side rates the other 1 to 5 with an optional comment (SOC-403 rule 5). The pair of
     * columns is read only through `aggregateRating`, and only from the minimum count up; no read
     * hands out one side's score, its author or a count below that minimum.
     */
    tutorRating: integer('tutor_rating'),
    tutorRatingComment: text('tutor_rating_comment'),
    tutorRatedAt: integer('tutor_rated_at'),
    learnerRating: integer('learner_rating'),
    learnerRatingComment: text('learner_rating_comment'),
    learnerRatedAt: integer('learner_rated_at'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('tutor_sessions_tutor_idx').on(t.tutor, t.startsAt),
    index('tutor_sessions_learner_idx').on(t.learner, t.startsAt),
  ],
)

/**
 * The record that a learner was told once that a tutor stopped (spec SOC-1106 rule 2). Narrow on
 * purpose: the stop, the learner, the session and the time it was sent. Nothing about delivery
 * state, because a notice is written in the same transaction that cancels the session.
 */
export const tutorStopNotices = table(
  'tutor_stop_notices',
  {
    id: text('id').primaryKey(),
    stopId: text('stop_id').notNull(),
    learner: text('learner').notNull(),
    sessionId: text('session_id').notNull(),
    sentAt: integer('sent_at').notNull(),
  },
  (t) => [index('tutor_stop_notices_learner_idx').on(t.learner, t.sentAt)],
)

/**
 * A note a tutor leaves after a session (spec SOC-404 rule 1). Readable by the two sides of the
 * session and nobody else; it is never inserted into a shared deck or course (rule 8).
 */
export const sessionNotes = table(
  'session_notes',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    author: text('author').notNull(),
    body: text('body').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('session_notes_session_idx').on(t.sessionId, t.createdAt)],
)

/**
 * A follow-up a tutor proposes after a session (spec SOC-404). `state` is visible to both sides and
 * `declined` is a state of its own: folding it into "never proposed" would lose the record that
 * stops a tutor proposing the same follow-up again. `task_id` is set only by an acceptance, so the
 * planner holds nothing before the learner agrees (rule 3).
 */
export const sessionFollowups = table(
  'session_followups',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    tutor: text('tutor').notNull(),
    learner: text('learner').notNull(),
    title: text('title').notNull(),
    dueAt: integer('due_at'),
    link: text('link'),
    state: text('state').notNull().default('proposed'),
    taskId: integer('task_id'),
    createdAt: integer('created_at').notNull(),
    decidedAt: integer('decided_at'),
  },
  (t) => [
    index('session_followups_session_idx').on(t.sessionId, t.createdAt),
    index('session_followups_learner_idx').on(t.learner, t.state),
  ],
)

/** A report of group content (SOC-501). The snapshot is the item as it was at report time. */
export const guildReports = table(
  'guild_reports',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id')
      .notNull()
      .references(() => guilds.id, { onDelete: 'cascade' }),
    reporter: text('reporter').notNull(),
    itemKey: text('item_key').notNull(),
    reason: text('reason').notNull(),
    snapshot: text('snapshot').notNull(),
    createdAt: integer('created_at').notNull(),
    reviewer: text('reviewer'),
    resolution: text('resolution'),
    resolutionNote: text('resolution_note'),
    decidedAt: integer('decided_at'),
  },
  (t) => [
    index('guild_reports_queue_idx').on(t.guildId, t.resolution, t.createdAt),
    index('guild_reports_reporter_idx').on(t.reporter, t.itemKey),
  ],
)

// ─── Tutoring requests (lane L9, migration 145) ─────────────────────────────

/** A learner's ask to one tutor, or open to candidates (SOC-1102). No price or rating column. */
export const tutorRequests = table(
  'tutor_requests',
  {
    id: text('id').primaryKey(),
    learner: text('learner').notNull(),
    tutor: text('tutor').notNull(),
    course: text('course').notNull(),
    topic: text('topic'),
    rangeStart: integer('range_start').notNull(),
    rangeEnd: integer('range_end').notNull(),
    mode: text('mode').$type<'single' | 'open'>().notNull(),
    state: text('state').$type<'pending' | 'accepted' | 'declined' | 'expired'>().notNull(),
    declineReason: text('decline_reason'),
    createdAt: integer('created_at').notNull(),
    answeredAt: integer('answered_at'),
  },
  (t) => [
    index('tutor_requests_tutor_idx').on(t.tutor, t.state, t.createdAt),
    index('tutor_requests_learner_idx').on(t.learner, t.createdAt),
  ],
)
export type TutorRequestRow = typeof tutorRequests.$inferSelect

// ─── Tutoring attendance, counters and caps (lane A13, migrations 343 to 345) ───

/** One side's recorded join of a tutoring session room (SOC-403). Attendance comes from this. */
export const tutorSessionJoins = table(
  'tutor_session_joins',
  {
    sessionId: text('session_id').notNull(),
    side: text('side').$type<'tutor' | 'learner'>().notNull(),
    joinedAt: integer('joined_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.side] })],
)

/** A cancellation before the start (SOC-408). One per session; no money, fee or refund column. */
export const tutorSessionCancellations = table('tutor_session_cancellations', {
  sessionId: text('session_id').primaryKey(),
  side: text('side').$type<'tutor' | 'learner'>().notNull(),
  kind: text('kind').$type<'on_time' | 'late'>().notNull(),
  at: integer('at').notNull(),
})

/** A counter-proposed time on a request, alternating sides (SOC-402 rule 5). */
export const tutorRequestCounters = table(
  'tutor_request_counters',
  {
    id: text('id').primaryKey(),
    requestId: text('request_id').notNull(),
    side: text('side').$type<'tutor' | 'learner'>().notNull(),
    startsAt: integer('starts_at').notNull(),
    minutes: integer('minutes').notNull(),
    state: text('state').$type<'open' | 'accepted' | 'superseded' | 'ended'>().notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('tutor_request_counters_req_idx').on(t.requestId, t.createdAt)],
)

/** A tutor's weekly cap on accepted sessions (SOC-402 rule 7). Absent row means no cap. */
export const tutorWeeklyCaps = table('tutor_weekly_caps', {
  tutor: text('tutor').primaryKey(),
  cap: integer('cap').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

/** One tutor stopping, then returning (SOC-1106). A time and a count, never content or a penalty. */
export const tutorStops = table(
  'tutor_stops',
  {
    id: text('id').primaryKey(),
    tutor: text('tutor').notNull(),
    stoppedAt: integer('stopped_at').notNull(),
    declinedCount: integer('declined_count').notNull().default(0),
    resumedAt: integer('resumed_at'),
  },
  (t) => [index('tutor_stops_tutor_idx').on(t.tutor, t.stoppedAt)],
)
export type TutorStopRow = typeof tutorStops.$inferSelect

/** One learner a tutor will not take requests from (SOC-1107 rules 5 and 6). Never shown to them. */
export const tutorBlocks = table(
  'tutor_blocks',
  {
    tutor: text('tutor').notNull(),
    learner: text('learner').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.tutor, t.learner] }),
    index('tutor_blocks_learner_idx').on(t.learner),
  ],
)
export type TutorBlockRow = typeof tutorBlocks.$inferSelect

// ─── The moderation log (lane L9, migration 146) ────────────────────────────

/** One moderator action, append-only: nothing updates or deletes a row (SOC-506). */
export const moderationLog = table(
  'moderation_log',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id').notNull(),
    actorId: text('actor_id').notNull(),
    actorRole: text('actor_role').notNull(),
    targetKind: text('target_kind').notNull(),
    targetId: text('target_id').notNull(),
    kind: text('kind').notNull(),
    reason: text('reason').notNull(),
    before: text('before'),
    after: text('after'),
    correctsId: text('corrects_id'),
    at: integer('at').notNull(),
  },
  (t) => [
    index('moderation_log_guild_idx').on(t.guildId, t.at),
    index('moderation_log_target_idx').on(t.targetId, t.at),
  ],
)
export type ModerationLogRow = typeof moderationLog.$inferSelect

// ─── Enforcement actions and appeals (lane L9, migration 147) ───────────────

/** One enforcement action with the expiry stated at the time, and one appeal per action (SOC-505). */
export const enforcementActions = table(
  'enforcement_actions',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id').notNull(),
    target: text('target').notNull(),
    kind: text('kind').$type<'warn' | 'mute' | 'suspend' | 'remove_content'>().notNull(),
    reason: text('reason').notNull(),
    appliedBy: text('applied_by').notNull(),
    expiresAt: integer('expires_at'),
    appealState: text('appeal_state')
      .$type<'none' | 'open' | 'upheld' | 'overturned'>()
      .notNull()
      .default('none'),
    appealBody: text('appeal_body'),
    appealDecidedBy: text('appeal_decided_by'),
    appealDecision: text('appeal_decision'),
    liftedAt: integer('lifted_at'),
    liftedBy: text('lifted_by'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('enforcement_target_idx').on(t.guildId, t.target, t.kind),
    index('enforcement_appeal_idx').on(t.guildId, t.appealState),
  ],
)
export type EnforcementActionRow = typeof enforcementActions.$inferSelect

// ─── Social rate limits (lane L9, migration 148) ────────────────────────────

/** One counter per person per action per hour window (SOC-503). */
export const socialCounters = table(
  'social_counters',
  {
    actor: text('actor').notNull(),
    action: text('action').notNull(),
    windowStart: integer('window_start').notNull(),
    used: integer('used').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.actor, t.action, t.windowStart] })],
)
export type SocialCounterRow = typeof socialCounters.$inferSelect

/** A lift a moderator grants for 24 hours, with the reason kept (SOC-503 rule 7). */
export const socialLimitLifts = table(
  'social_limit_lifts',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id').notNull(),
    target: text('target').notNull(),
    reason: text('reason').notNull(),
    grantedBy: text('granted_by').notNull(),
    until: integer('until').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [index('social_limit_lifts_target_idx').on(t.target, t.until)],
)
export type SocialLimitLiftRow = typeof socialLimitLifts.$inferSelect

// ─── Shared material and copyright (lane L9, migration 149) ─────────────────

/** The licence an author states when publishing, shown as they wrote it (SOC-504). */
export const libraryLicences = table('library_licences', {
  itemId: text('item_id').primaryKey(),
  author: text('author').notNull(),
  rightsConfirmed: integer('rights_confirmed', { mode: 'boolean' }).notNull(),
  licence: text('licence'),
  at: integer('at').notNull(),
})
export type LibraryLicenceRow = typeof libraryLicences.$inferSelect

/** A copyright report and its takedown state, with the one response an author may attach. */
export const libraryTakedowns = table(
  'library_takedowns',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id').notNull(),
    guildId: integer('guild_id').notNull(),
    reporter: text('reporter').notNull(),
    originalWork: text('original_work').notNull(),
    relationship: text('relationship').notNull(),
    body: text('body'),
    state: text('state').$type<'reported' | 'taken_down' | 'restored'>().notNull(),
    authorResponse: text('author_response'),
    decidedBy: text('decided_by'),
    createdAt: integer('created_at').notNull(),
    decidedAt: integer('decided_at'),
  },
  (t) => [
    index('library_takedowns_item_idx').on(t.itemId, t.state),
    index('library_takedowns_guild_idx').on(t.guildId, t.state),
  ],
)
export type LibraryTakedownRow = typeof libraryTakedowns.$inferSelect

// ─── Community library items (lane L9, migration 150) ───────────────────────

/** A shared snapshot of a deck, card set or quiz, with its licence line and listing state (SOC-701). */
export const communityItems = table(
  'community_items',
  {
    id: text('id').primaryKey(),
    kind: text('kind').$type<'deck' | 'card_set' | 'quiz'>().notNull(),
    author: text('author').notNull(),
    language: text('language').notNull(),
    licenceLine: text('licence_line'),
    /** What the person publishing called it (migration 611). Null on rows written before it. */
    title: text('title'),
    /** The item's own version when it was shared (migration 611). Null on older rows. */
    version: integer('version'),
    snapshot: text('snapshot').notNull(),
    copyCount: integer('copy_count').notNull().default(0),
    state: text('state')
      .$type<'pending' | 'listed' | 'changes_requested' | 'rejected' | 'unshared'>()
      .notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('community_items_state_idx').on(t.state, t.language)],
)
export type CommunityItemRow = typeof communityItems.$inferSelect

/** Party raids (SOC-1404): the raid state as validated JSON, with its event, target and end time. */
export const partyRaids = table(
  'party_raids',
  {
    id: text('id').primaryKey(),
    eventId: text('event_id'),
    /** Validated by partyRaidStateSchema in @learning-hub/core/online before it is written or read. */
    stateJson: text('state_json').notNull(),
    target: integer('target').notNull(),
    endsAt: text('ends_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [index('party_raids_event_idx').on(t.eventId)],
)
export type PartyRaidRow = typeof partyRaids.$inferSelect

/**
 * An event's result (SOC-1406), written once when it ends. There is no member column and no member
 * table: the result cannot rank people because there is nowhere to put them.
 */
export const eventResults = table('event_results', {
  eventId: text('event_id').primaryKey(),
  total: integer('total').notNull(),
  goal: integer('goal').notNull(),
  met: integer('met').notNull(),
  membersJoined: integer('members_joined').notNull(),
  milestoneLevel: integer('milestone_level'),
  bonusPercent: integer('bonus_percent').notNull(),
  computedAt: text('computed_at').notNull(),
})
export type EventResultRow = typeof eventResults.$inferSelect

/** One recorded listing decision with the automated results that preceded it (SOC-702). */
export const communityReviews = table(
  'community_reviews',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id').notNull(),
    automatedResults: text('automated_results').notNull(),
    path: text('path').$type<'automated_only' | 'human'>().notNull(),
    decision: text('decision').$type<'list' | 'changes' | 'reject'>(),
    reasonCode: text('reason_code'),
    note: text('note'),
    reviewer: text('reviewer'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('community_reviews_item_idx').on(t.itemId, t.createdAt)],
)
export type CommunityReviewRow = typeof communityReviews.$inferSelect

/** One row per copier of a listed item, so the count rises once per person (SOC-703). */
export const communityCopies = table(
  'community_copies',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id').notNull(),
    copier: text('copier').notNull(),
    deckId: text('deck_id').notNull(),
    creditVisible: integer('credit_visible').notNull().default(1),
    withdrawnNotice: integer('withdrawn_notice').notNull().default(0),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('community_copies_item_idx').on(t.itemId, t.copier)],
)
export type CommunityCopyRow = typeof communityCopies.$inferSelect

/** One report of a listed item per person, kept for the life of the item (SOC-707). */
export const communityReports = table(
  'community_reports',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id').notNull(),
    reporter: text('reporter').notNull(),
    reasonCode: text('reason_code').notNull(),
    note: text('note'),
    state: text('state').$type<'open' | 'unfounded' | 'upheld'>().notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    decidedAt: integer('decided_at'),
    decidedBy: text('decided_by'),
  },
  (t) => [index('community_reports_item_idx').on(t.itemId, t.state)],
)
export type CommunityReportRow = typeof communityReports.$inferSelect

/** One message in a group room; a reply points at its thread's root (SOC-1701, SOC-1702). */
export const groupMessages = table(
  'group_messages',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id').notNull(),
    author: text('author').notNull(),
    body: text('body').notNull(),
    parentId: text('parent_id'),
    createdAt: integer('created_at').notNull(),
    editedAt: integer('edited_at'),
    deletedAt: integer('deleted_at'),
  },
  (t) => [index('group_messages_guild_idx').on(t.guildId, t.createdAt)],
)
export type GroupMessageRow = typeof groupMessages.$inferSelect

/**
 * A link preview on a group message (SOC-1707). One row per message at most. Only filtered text is
 * stored, never the raw page, and the row can be removed without touching the message.
 */
export const groupLinkPreviews = table('group_link_previews', {
  messageId: text('message_id').primaryKey(),
  guildId: integer('guild_id').notNull(),
  url: text('url').notNull(),
  host: text('host'),
  title: text('title'),
  description: text('description'),
  state: text('state').$type<'ready' | 'pending' | 'refused'>().notNull(),
  refusal: text('refusal'),
  filtered: integer('filtered').notNull().default(0),
  fetchedAt: text('fetched_at'),
})
export type GroupLinkPreviewRow = typeof groupLinkPreviews.$inferSelect

/** A shareable course link (LMS-147). Withdrawing sets a date; the row stays so enrolment history stands. */
export const courseShareLinks = table(
  'course_share_links',
  {
    token: text('token').primaryKey(),
    courseId: integer('course_id').notNull(),
    sharedBy: text('shared_by').notNull(),
    visibility: text('visibility').$type<'link' | 'invite'>().notNull(),
    createdAt: text('created_at').notNull(),
    withdrawnAt: text('withdrawn_at'),
  },
  (t) => [index('course_share_links_course_idx').on(t.courseId)],
)
export type CourseShareLinkRow = typeof courseShareLinks.$inferSelect

/** A theme collection (MKT-1400): 2 to 20 themes in a manual order, owned by a person or a team. */
export const themeCollections = table(
  'theme_collections',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description'),
    ownerKind: text('owner_kind').$type<'user' | 'team'>().notNull(),
    ownerId: text('owner_id').notNull(),
    itemsJson: text('items_json').notNull(),
    installs: integer('installs').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [index('theme_collections_owner_idx').on(t.ownerKind, t.ownerId)],
)
export type ThemeCollectionRow = typeof themeCollections.$inferSelect

/** A resolved mention: one row per person per message, so a repeat never doubles it (SOC-1701). */
export const messageMentions = table(
  'message_mentions',
  {
    id: text('id').primaryKey(),
    messageId: text('message_id').notNull(),
    guildId: integer('guild_id').notNull(),
    mentioned: text('mentioned').notNull(),
    resolved: integer('resolved').notNull().default(1),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('message_mentions_person_idx').on(t.mentioned, t.guildId)],
)
export type MessageMentionRow = typeof messageMentions.$inferSelect

/** One read position per person per group, which is what the unread count comes from (SOC-1704). */
export const groupReadPositions = table('group_read_positions', {
  guildId: integer('guild_id').notNull(),
  reader: text('reader').notNull(),
  lastReadMessageId: text('last_read_message_id'),
  lastReadAt: integer('last_read_at').notNull(),
})
export type GroupReadPositionRow = typeof groupReadPositions.$inferSelect

/** One connection beat per person per room; a stale beat is deleted, so no presence history stays (SOC-801). */
export const presenceBeats = table(
  'presence_beats',
  {
    guildId: integer('guild_id').notNull(),
    alias: text('alias').notNull(),
    lastSeenAt: integer('last_seen_at').notNull(),
    hidden: integer('hidden').notNull().default(0),
  },
  (t) => [index('presence_beats_guild_idx').on(t.guildId, t.lastSeenAt)],
)
export type PresenceBeatRow = typeof presenceBeats.$inferSelect

/** A room's readable code and the moment it was released, for the 24 hour reuse window (SOC-803). */
export const roomCodes = table('room_codes', {
  code: text('code').primaryKey(),
  guildId: integer('guild_id').notNull(),
  createdAt: integer('created_at').notNull(),
  releasedAt: integer('released_at'),
})
export type RoomCodeRow = typeof roomCodes.$inferSelect

/** Wrong join attempts, kept only for the five-a-minute wait (SOC-803). */
export const roomCodeAttempts = table(
  'room_code_attempts',
  {
    id: text('id').primaryKey(),
    actor: text('actor').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [index('room_code_attempts_actor_idx').on(t.actor, t.at)],
)
export type RoomCodeAttemptRow = typeof roomCodeAttempts.$inferSelect

/** A report about a group, a room or a person, with ids of attached messages and no message text (SOC-2101). */
export const subjectReports = table(
  'subject_reports',
  {
    id: text('id').primaryKey(),
    reporter: text('reporter').notNull(),
    subjectKind: text('subject_kind').$type<'group' | 'room' | 'person'>().notNull(),
    subjectId: text('subject_id').notNull(),
    category: text('category').notNull(),
    note: text('note'),
    attachments: text('attachments', { mode: 'json' }).$type<string[]>().notNull(),
    routing: text('routing').$type<'group' | 'moderation'>().notNull(),
    state: text('state')
      .$type<'open' | 'needs_information' | 'closed_with_action' | 'closed_without_action'>()
      .notNull(),
    closingReason: text('closing_reason'),
    createdAt: integer('created_at').notNull(),
    closedAt: integer('closed_at'),
  },
  (t) => [index('subject_reports_subject_idx').on(t.subjectKind, t.subjectId, t.state)],
)
export type SubjectReportRow = typeof subjectReports.$inferSelect

/** Who read a report, kept for the moderation path alone (SOC-2103). */
export const subjectReportReads = table(
  'subject_report_reads',
  {
    id: text('id').primaryKey(),
    reportId: text('report_id').notNull(),
    reader: text('reader').notNull(),
    readAt: integer('read_at').notNull(),
  },
  (t) => [index('subject_report_reads_report_idx').on(t.reportId, t.readAt)],
)
export type SubjectReportReadRow = typeof subjectReportReads.$inferSelect

/** One closure per group: when it closed, when members were told, and how many there were (SOC-1805). */
export const guildClosures = table('guild_closures', {
  guildId: integer('guild_id').primaryKey(),
  closedAt: integer('closed_at').notNull(),
  noticeSentAt: integer('notice_sent_at'),
  memberCount: integer('member_count').notNull().default(0),
})
export type GuildClosureRow = typeof guildClosures.$inferSelect

/** One learner's enrolment in one course (LMS-083): state, the times that matter, last activity. */
export const enrollments = table(
  'enrollments',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    state: text('state').$type<'active' | 'requested' | 'left'>().notNull(),
    enrolledAt: integer('enrolled_at'),
    requestedAt: integer('requested_at'),
    leftAt: integer('left_at'),
    /** Shown in the learner's course list, so the list is ordered by what happened last. */
    lastActivityAt: integer('last_activity_at'),
  },
  (t) => [
    uniqueIndex('enrollments_course_user_idx').on(t.courseId, t.userId),
    index('enrollments_user_idx').on(t.userId),
  ],
)
export type EnrollmentRow = typeof enrollments.$inferSelect

/** An assignment in a course (LMS-090): what to hand in, how it is judged, when it is due. */
export const assignments = table(
  'assignments',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    unitId: integer('unit_id'),
    title: text('title').notNull(),
    instructions: text('instructions').notNull().default(''),
    /** Absolute time; the zone is stated beside it, so the due moment never moves. */
    dueAt: integer('due_at'),
    zone: text('zone'),
    /** A whole number, not money: it cannot be exchanged for anything (LMS-090 rule 6). */
    pointsMax: integer('points_max'),
    submissionKind: text('submission_kind')
      .$type<'text' | 'file' | 'files' | 'project_stage'>()
      .notNull()
      .default('text'),
    rubricId: text('rubric_id'),
    state: text('state').$type<'draft' | 'published'>().notNull().default('draft'),
    /** Another version is allowed, and how many (LMS-093 rule 1: one by default). */
    resubmissionAllowed: integer('resubmission_allowed', { mode: 'boolean' })
      .notNull()
      .default(true),
    resubmissionMax: integer('resubmission_max').notNull().default(1),
    /** The version being graded: the latest unless a teacher marked an earlier one. */
    gradedSubmissionId: integer('graded_submission_id'),
    /** Set when a teacher reopened an assignment after a grade (LMS-093 rule 6). */
    reopenedAt: integer('reopened_at'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    publishedAt: integer('published_at'),
  },
  (t) => [index('assignments_course_idx').on(t.courseId, t.state)],
)
export type AssignmentRow = typeof assignments.$inferSelect

/** Work handed in for an assignment (LMS-091): the bytes' checksum, the time, the late mark, a reference. */
export const submissions = table(
  'submissions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    assignmentId: integer('assignment_id')
      .notNull()
      .references(() => assignments.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    kind: text('kind')
      .$type<'text' | 'file' | 'files' | 'project_stage'>()
      .notNull()
      .default('text'),
    text: text('text'),
    /** Names and sizes only: the bytes live in the media store (LMS-072). */
    files: text('files', { mode: 'json' })
      .$type<{ name: string; bytes: number }[]>()
      .notNull()
      .default([]),
    /** The checksum of what was submitted, so a later dispute is settled from the record. */
    checksum: text('checksum').notNull(),
    /** Short, Latin and digits, unique, and carrying no ids (LMS-092 rule 1 and 5). */
    reference: text('reference').notNull(),
    submittedAt: integer('submitted_at').notNull(),
    /** Each submission is its own version with its own time and receipt; none is overwritten. */
    versionNo: integer('version_no').notNull().default(1),
    /** True on the version being graded, so the learner sees which one counts. */
    graded: integer('graded', { mode: 'boolean' }).notNull().default(false),
    late: integer('late', { mode: 'boolean' }).notNull().default(false),
    deletedAt: integer('deleted_at'),
  },
  (t) => [
    uniqueIndex('submissions_reference_idx').on(t.reference),
    index('submissions_assignment_user_idx').on(t.assignmentId, t.userId),
  ],
)
export type SubmissionRow = typeof submissions.$inferSelect

/** A later due time for one learner, recorded with who granted it (LMS-094 rule 8). */
export const extensions = table(
  'extensions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    assignmentId: integer('assignment_id')
      .notNull()
      .references(() => assignments.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    newDueAt: integer('new_due_at').notNull(),
    grantedBy: text('granted_by').notNull(),
    createdAt: integer('created_at').notNull(),
    /** The reason code the extension states (LMS-168 rule 2); null on rows granted before it. */
    reasonCode: text('reason_code'),
    /** Internal note, kept to the course owner. */
    note: text('note').notNull().default(''),
    /** Withdrawing restores the course due time and keeps the record (LMS-168 rule 5). */
    withdrawnAt: integer('withdrawn_at'),
  },
  (t) => [uniqueIndex('extensions_assignment_user_idx').on(t.assignmentId, t.userId)],
)
export type ExtensionRow = typeof extensions.$inferSelect

/** A message to everyone enrolled in a course (migration 211, LMS-192). No reply, no reaction. */
export const courseAnnouncements = table(
  'course_announcements',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    authorId: text('author_id').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    postedAt: integer('posted_at').notNull(),
    /** The enrolled learners it reached when it was posted. */
    recipients: integer('recipients').notNull(),
    /** Withdrawing hides it from the course page and keeps the record. */
    withdrawnAt: integer('withdrawn_at'),
    /** 'routine', 'important' or 'material_change' (the generated notice of LMS-195). Migration 719. */
    kind: text('kind').notNull().default('routine'),
    /** The earlier announcement this one corrects (LMS-196 rule 4): a correction is a new row. */
    correctsId: integer('corrects_id'),
  },
  (t) => [index('course_announcements_course_idx').on(t.courseId, t.postedAt)],
)
export type CourseAnnouncementRow = typeof courseAnnouncements.$inferSelect

/**
 * A learner's notification level for one course (LMS-198): 'all', 'important' or 'none'. It covers
 * announcements only, never discussion replies. No teacher query reads this table (rule 6).
 */
export const courseNotificationLevels = table(
  'course_notification_levels',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    level: text('level').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [uniqueIndex('course_notification_levels_uq').on(t.courseId, t.userId)],
)

/**
 * What was decided about notifying one learner of one announcement (LMS-194, LMS-199). It records
 * the decision and its reason, never an open or a read: no column here says a learner saw anything.
 * `send_no` is 1 for the first send and counts a re-send as its own action.
 */
export const courseAnnouncementDeliveries = table(
  'course_announcement_deliveries',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    announcementId: integer('announcement_id')
      .notNull()
      .references(() => courseAnnouncements.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    sendNo: integer('send_no').notNull().default(1),
    /** A notification-center DeliveryDecision. */
    decision: text('decision').notNull(),
    reason: text('reason').notNull(),
    push: integer('push', { mode: 'boolean' }).notNull(),
    /** When the push goes out; null when it is never pushed. */
    deliverAt: integer('deliver_at'),
    decidedAt: integer('decided_at').notNull(),
  },
  (t) => [
    uniqueIndex('course_announcement_deliveries_uq').on(t.announcementId, t.userId, t.sendNo),
    index('course_announcement_deliveries_decided_idx').on(t.decidedAt),
  ],
)

/**
 * Who teaches a course (LMS-056 roles, LMS-205 a record that survives the teacher leaving). A row is
 * added when a teacher joins and stays when they leave: `removed_at` records the leaving and deletes
 * nothing, so a mark given in that time still names its author. A course with rows but no current one
 * is unstaffed: it stays listed, its learners keep their records, and new enrolments pause. A course
 * with no rows at all predates the roster and is not called unstaffed.
 */
export const courseTeachers = table(
  'course_teachers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    /** The account that teaches it. */
    teacherId: text('teacher_id').notNull(),
    /** The name kept on the row, so a departed teacher still has a name on every mark they gave. */
    teacherName: text('teacher_name').notNull(),
    role: text('role')
      .$type<'owner' | 'co_teacher' | 'assistant'>()
      .notNull()
      .default('co_teacher'),
    addedAt: integer('added_at').notNull(),
    addedBy: text('added_by').notNull(),
    /** Leaving deletes nothing: the row keeps who left, when, and why. */
    removedAt: integer('removed_at'),
    removedBy: text('removed_by'),
    removedReason: text('removed_reason'),
  },
  (t) => [
    index('course_teachers_course_idx').on(t.courseId, t.removedAt),
    index('course_teachers_teacher_idx').on(t.teacherId),
  ],
)
export type CourseTeacherRow = typeof courseTeachers.$inferSelect

/** Every add and removal with its actor, so a returning teacher's path is on the record (LMS-205). */
export const courseTeacherAudit = table(
  'course_teacher_audit',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    teacherId: text('teacher_id').notNull(),
    action: text('action').$type<'added' | 'removed'>().notNull(),
    role: text('role').$type<'owner' | 'co_teacher' | 'assistant'>().notNull(),
    at: integer('at').notNull(),
    actorId: text('actor_id').notNull(),
    reason: text('reason'),
  },
  (t) => [index('course_teacher_audit_course_idx').on(t.courseId, t.at)],
)
export type CourseTeacherAuditRow = typeof courseTeacherAudit.$inferSelect

/** What "complete" means for a course, versioned so an older audit can be marked out of date (212). */
export const courseCompletionRules = table('course_completion_rules', {
  courseId: integer('course_id')
    .primaryKey()
    .references(() => courses.id, { onDelete: 'cascade' }),
  version: integer('version').notNull(),
  minLessonCompletion: real('min_lesson_completion').notNull(),
  requireFinalExam: integer('require_final_exam', { mode: 'boolean' }).notNull(),
  examPassScore: real('exam_pass_score').notNull(),
  requireProjects: integer('require_projects', { mode: 'boolean' }).notNull(),
  updatedAt: integer('updated_at').notNull(),
  updatedBy: text('updated_by').notNull(),
})

/** One audit run (LMS-130). The row is the record; nothing edits it afterwards. */
export const completionAudits = table(
  'completion_audits',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    ruleVersion: integer('rule_version'),
    contentVersion: integer('content_version').notNull(),
    ranAt: integer('ran_at').notNull(),
    ranBy: text('ran_by').notNull(),
    fingerprint: text('fingerprint').notNull(),
    resultJson: text('result_json').notNull(),
  },
  (t) => [index('completion_audits_course_idx').on(t.courseId, t.ranAt)],
)

/** Append-only record of audit and rule actions (LMS-136). No route updates or deletes a row. */
export const certificateAuditLog = table(
  'certificate_audit_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    at: integer('at').notNull(),
    actorId: text('actor_id').notNull(),
    actorRole: text('actor_role').notNull(),
    action: text('action').notNull(),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    ruleVersion: integer('rule_version'),
    summaryJson: text('summary_json').notNull(),
  },
  (t) => [index('certificate_audit_log_course_idx').on(t.courseId, t.at)],
)

/** A bulk re-certification run (LMS-137): its place, counts and state, so it can stop and resume. */
export const recertificationRuns = table(
  'recertification_runs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** Null means every course with a certificate. */
    courseId: integer('course_id').references(() => courses.id, { onDelete: 'cascade' }),
    startedBy: text('started_by').notNull(),
    startedAt: integer('started_at').notNull(),
    finishedAt: integer('finished_at'),
    countsJson: text('counts_json').notNull(),
    state: text('state').$type<'running' | 'stopped' | 'done'>().notNull().default('running'),
    /** The last certificate id handled; the next batch starts after it. */
    cursorCertificateId: integer('cursor_certificate_id').notNull().default(0),
  },
  (t) => [index('recertification_runs_state_idx').on(t.state, t.startedAt)],
)

/** A reopen after a grade, recorded so resubmitting is never silent (LMS-093 rule 6). */
export const submissionReopens = table(
  'submission_reopens',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    assignmentId: integer('assignment_id')
      .notNull()
      .references(() => assignments.id, { onDelete: 'cascade' }),
    reopenedBy: text('reopened_by').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('submission_reopens_assignment_idx').on(t.assignmentId, t.createdAt)],
)
export type SubmissionReopenRow = typeof submissionReopens.$inferSelect

/** Retake rules of a course's final exam (214, LMS-224): null means no gap and no limit. */
export const courseExamSettings = table('course_exam_settings', {
  courseId: integer('course_id')
    .primaryKey()
    .references(() => courses.id, { onDelete: 'cascade' }),
  cooldownMinutes: integer('cooldown_minutes'),
  maxAttempts: integer('max_attempts'),
  updatedAt: integer('updated_at').notNull(),
  updatedBy: text('updated_by').notNull(),
})
/** A pass mark a course sets for itself, over the mark in its spec (441, LMS-027, LMS-225). */
export const coursePassMarks = table('course_pass_marks', {
  courseId: integer('course_id')
    .primaryKey()
    .references(() => courses.id, { onDelete: 'cascade' }),
  /** A fraction above 0 and up to 1. */
  passMark: real('pass_mark').notNull(),
  updatedAt: integer('updated_at').notNull(),
  updatedBy: text('updated_by').notNull(),
})
/** Every pass mark change with the value before and after (LMS-027 rule 8). */
export const coursePassMarkAudit = table(
  'course_pass_mark_audit',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    beforeMark: real('before_mark'),
    afterMark: real('after_mark'),
    at: integer('at').notNull(),
    actorId: text('actor_id').notNull(),
    /** Issued certificates whose stored score is under the new mark. Nothing is changed for them. */
    certificatesBelow: integer('certificates_below').notNull().default(0),
  },
  (t) => [index('course_pass_mark_audit_course_idx').on(t.courseId, t.at)],
)
/** The one warning before a learner's record window ends, kept once it has been read (213, LMS-200). */
export const learnerRecordNotices = table(
  'learner_record_notices',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    accessEndedAt: integer('access_ended_at').notNull(),
    warnedAt: integer('warned_at').notNull(),
  },
  (t) => [uniqueIndex('learner_record_notices_course_user_idx').on(t.courseId, t.userId)],
)

/** The feedback for one submission version (LMS-095): picks, per-criterion notes, the total, release. */
export const feedback = table(
  'feedback',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    picks: text('picks', { mode: 'json' })
      .$type<{ criterionId: string; level: string; points: number }[]>()
      .notNull()
      .default([]),
    notes: text('notes', { mode: 'json' })
      .$type<{ criterionId: string; note: string }[]>()
      .notNull()
      .default([]),
    overallNote: text('overall_note').notNull().default(''),
    total: integer('total'),
    /** Null until the teacher releases it, which is what hides it from the learner. */
    releasedAt: integer('released_at'),
    releasedBy: text('released_by'),
    readAt: integer('read_at'),
  },
  (t) => [uniqueIndex('feedback_submission_idx').on(t.submissionId)],
)
export type FeedbackRow = typeof feedback.$inferSelect

/** A regrade keeps the previous total, the new one, the reason and the teacher (LMS-096). */
export const gradeChanges = table(
  'grade_changes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    previousTotal: integer('previous_total').notNull(),
    newTotal: integer('new_total').notNull(),
    reason: text('reason').notNull(),
    actorId: text('actor_id').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('grade_changes_submission_idx').on(t.submissionId, t.createdAt)],
)
export type GradeChangeRow = typeof gradeChanges.$inferSelect

/** One regrade request per assignment per learner (LMS-096 rule 8). */
export const regradeRequests = table(
  'regrade_requests',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    note: text('note').notNull().default(''),
    state: text('state').notNull().default('open'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('regrade_requests_submission_idx').on(t.submissionId)],
)
export type RegradeRequestRow = typeof regradeRequests.$inferSelect

/** Every gradebook export is recorded with the teacher, the course and the row count (LMS-097). */
export const gradebookExports = table(
  'gradebook_exports',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    actorId: text('actor_id').notNull(),
    rowCount: integer('row_count').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('gradebook_exports_course_idx').on(t.courseId, t.createdAt)],
)
export type GradebookExportRow = typeof gradebookExports.$inferSelect

/** One marking scale per course, with its bands, rounding rule and half mark setting (LMS-150, LMS-152). */
export const courseScales = table(
  'course_scales',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    kind: text('kind').notNull().default('points'),
    bands: text('bands', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    rounding: text('rounding').notNull().default('half_up'),
    halfMarks: integer('half_marks', { mode: 'boolean' }).notNull().default(false),
    passThreshold: integer('pass_threshold'),
    setAt: integer('set_at').notNull(),
    setBy: text('set_by').notNull().default(''),
  },
  (t) => [uniqueIndex('course_scales_course_idx').on(t.courseId)],
)
export type CourseScaleRow = typeof courseScales.$inferSelect

/** A rubric per assessment: criteria, their levels and each level's own points (LMS-151). */
export const rubrics = table(
  'rubrics',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    assignmentId: integer('assignment_id')
      .notNull()
      .references(() => assignments.id, { onDelete: 'cascade' }),
    criteria: text('criteria', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    totalPoints: integer('total_points').notNull().default(0),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('rubrics_assignment_idx').on(t.assignmentId)],
)
export type RubricRow = typeof rubrics.$inferSelect

/** The raw and released value of a mark, so rounding never loses what the teacher entered (LMS-152). */
export const attemptMarks = table(
  'attempt_marks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    rawValue: real('raw_value').notNull(),
    releasedValue: integer('released_value').notNull(),
    releasedAt: integer('released_at').notNull(),
    releasedBy: text('released_by').notNull().default(''),
  },
  (t) => [uniqueIndex('attempt_marks_submission_idx').on(t.submissionId)],
)
export type AttemptMarkRow = typeof attemptMarks.$inferSelect

/** A first and a second mark on one submission, each with its marker and comments (LMS-153). */
export const markReviews = table(
  'mark_reviews',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    markerId: text('marker_id').notNull(),
    kind: text('kind').notNull().default('first'),
    value: real('value').notNull(),
    comments: text('comments').notNull().default(''),
    at: integer('at').notNull(),
  },
  (t) => [uniqueIndex('mark_reviews_marker_idx').on(t.submissionId, t.kind)],
)
export type MarkReviewRow = typeof markReviews.$inferSelect

/** The adjudicator's decision when the two marks are more than a band apart (LMS-153). */
export const markAdjudications = table(
  'mark_adjudications',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    adjudicatorId: text('adjudicator_id').notNull(),
    value: real('value').notNull(),
    reason: text('reason').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [uniqueIndex('mark_adjudications_submission_idx').on(t.submissionId)],
)
export type MarkAdjudicationRow = typeof markAdjudications.$inferSelect

/** How and when an assessment releases, with a hold per learner and its reason (LMS-154). */
export const assessmentReleases = table(
  'assessment_releases',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    assignmentId: integer('assignment_id')
      .notNull()
      .references(() => assignments.id, { onDelete: 'cascade' }),
    mode: text('mode').notNull().default('manual'),
    scheduledAt: integer('scheduled_at'),
    releasedAt: integer('released_at'),
    zone: text('zone').notNull().default('UTC'),
    held: text('held', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('assessment_releases_assignment_idx').on(t.assignmentId)],
)
export type AssessmentReleaseRow = typeof assessmentReleases.$inferSelect

/** One row per correction of a released mark, keeping the earlier value and its release time (LMS-157). */
export const markCorrections = table(
  'mark_corrections',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    oldValue: real('old_value').notNull(),
    newValue: real('new_value').notNull(),
    oldReleasedAt: integer('old_released_at').notNull(),
    reason: text('reason').notNull(),
    note: text('note').notNull(),
    actorId: text('actor_id').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [index('mark_corrections_submission_idx').on(t.submissionId, t.at)],
)
export type MarkCorrectionRow = typeof markCorrections.$inferSelect

/** A gradebook category with its weight (LMS-008). Weights are stated, never assumed. */
export const gradeCategories = table(
  'grade_categories',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    label: text('label').notNull(),
    weight: real('weight').notNull().default(0),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('grade_categories_course_idx').on(t.courseId, t.sortOrder)],
)
export type GradeCategoryRow = typeof gradeCategories.$inferSelect

/** A grading period: an item inside the window counts, one outside does not (LMS-008). */
export const gradePeriods = table(
  'grade_periods',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    label: text('label').notNull(),
    fromAt: integer('from_at').notNull(),
    toAt: integer('to_at').notNull(),
  },
  (t) => [index('grade_periods_course_idx').on(t.courseId, t.fromAt)],
)
export type GradePeriodRow = typeof gradePeriods.$inferSelect

/** Which category and period an assignment sits in, and whether it counts at all (LMS-008). */
export const gradeItems = table(
  'grade_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    assignmentId: integer('assignment_id').references(() => assignments.id, {
      onDelete: 'cascade',
    }),
    categoryId: text('category_id'),
    periodId: text('period_id'),
    excluded: integer('excluded', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [uniqueIndex('grade_items_assignment_idx').on(t.assignmentId)],
)
export type GradeItemRow = typeof gradeItems.$inferSelect

/** The missing grade rule per course: skip by default, or count as zero (LMS-008). */
export const gradebookSettings = table(
  'gradebook_settings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    missingRule: text('missing_rule').notNull().default('skip'),
  },
  (t) => [uniqueIndex('gradebook_settings_course_idx').on(t.courseId)],
)
export type GradebookSettingsRow = typeof gradebookSettings.$inferSelect

/** Every gradebook change with who made it: a weight change is never silent (LMS-008). */
export const gradeHistory = table(
  'grade_history',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    action: text('action').notNull(),
    detail: text('detail').notNull().default(''),
    actorId: text('actor_id').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [index('grade_history_course_idx').on(t.courseId, t.at)],
)
export type GradeHistoryRow = typeof gradeHistory.$inferSelect

/** Extra time on every timed assessment in one course for one learner (LMS-169). */
export const accommodations = table(
  'accommodations',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    /** percent adds to the base; minutes adds a stated number of minutes. */
    kind: text('kind').$type<'percent' | 'minutes'>().notNull(),
    factorValue: integer('factor_value').notNull(),
    reasonCode: text('reason_code').notNull(),
    note: text('note').notNull().default(''),
    grantedBy: text('granted_by').notNull(),
    grantedAt: integer('granted_at').notNull(),
    withdrawnAt: integer('withdrawn_at'),
    /** The learner may hide their own line; hiding changes nothing else (LMS-170 rule 7). */
    hiddenByLearner: integer('hidden_by_learner', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [index('accommodations_course_idx').on(t.courseId, t.userId)],
)
export type AccommodationRow = typeof accommodations.$inferSelect

/** The term review of live extensions and accommodations (LMS-174), append-only. */
export const accommodationReviews = table(
  'accommodation_reviews',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    termStart: integer('term_start').notNull(),
    termEnd: integer('term_end').notNull(),
    itemKind: text('item_kind').$type<'extension' | 'accommodation' | 'request'>().notNull(),
    itemId: integer('item_id').notNull(),
    /** null until the reviewer decides, so an unreviewed item is listed rather than expired. */
    decision: text('decision').$type<'keep' | 'end'>(),
    reviewerId: text('reviewer_id'),
    decidedAt: integer('decided_at'),
  },
  (t) => [uniqueIndex('accommodation_reviews_item_idx').on(t.termStart, t.itemKind, t.itemId)],
)
export type AccommodationReviewRow = typeof accommodationReviews.$inferSelect

/** A timed run with the limit it started with, so a resume never re-reads the accommodation (LMS-173). */
export const attemptRuns = table(
  'attempt_runs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: text('attempt_id').notNull(),
    userId: text('user_id').notNull(),
    startedAt: integer('started_at').notNull(),
    limitSeconds: integer('limit_seconds').notNull(),
    state: text('state').$type<'running' | 'submitted' | 'interrupted'>().notNull(),
    interruptedAt: integer('interrupted_at'),
    /** When the run ended, so a duration statistic is a real duration and not a limit. */
    endedAt: integer('ended_at'),
    /** Statistics only: an accommodated run is left out of duration averages. */
    accommodated: integer('accommodated', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [index('attempt_runs_attempt_idx').on(t.attemptId)],
)
export type AttemptRunRow = typeof attemptRuns.$inferSelect

/** A learner's skip of a retired course inside a track (LMS-178), recorded so completion stays honest. */
export const trackCourseSkips = table(
  'track_course_skips',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    trackId: integer('track_id')
      .notNull()
      .references(() => tracks.id, { onDelete: 'cascade' }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    skippedAt: integer('skipped_at').notNull(),
  },
  (t) => [uniqueIndex('track_course_skips_idx').on(t.trackId, t.courseId, t.userId)],
)
export type TrackCourseSkipRow = typeof trackCourseSkips.$inferSelect

/** A notice to a learner about what a retirement changes, and a cancellation when one is dropped (LMS-180, LMS-181). */
export const courseAccessNotices = table(
  'course_access_notices',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    kind: text('kind').$type<'retirement' | 'cancelled'>().notNull(),
    reason: text('reason').notNull().default(''),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('course_access_notices_course_idx').on(t.courseId, t.userId)],
)
export type CourseAccessNoticeRow = typeof courseAccessNotices.$inferSelect
/** Snoozed notifications (migration 079). `redeliveredAt` set once the item came back. */
export const notificationSnoozes = table(
  'notification_snoozes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    channel: text('channel').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull().default(''),
    actionUrl: text('action_url'),
    until: text('until').notNull(),
    redeliveredAt: text('redelivered_at'),
    createdAt: text('created_at').notNull(),
    cancelledAt: text('cancelled_at'),
  },
  (t) => [index('notification_snoozes_due_idx').on(t.redeliveredAt, t.cancelledAt, t.until)],
)
export type NotificationSnoozeRow = typeof notificationSnoozes.$inferSelect
// ─── Template builder (spec 49, migration 136) ──────────────────────────────

/** One working template document. Device-local (sync.ts SKIP_TABLES). */
export const templateDrafts = table(
  'template_drafts',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    docJson: text('doc_json').notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (t) => [index('template_drafts_updated_idx').on(t.deletedAt, t.updatedAt)],
)
export type TemplateDraftRow = typeof templateDrafts.$inferSelect

/** An immutable saved copy of a template at one version. */
export const templateReleases = table(
  'template_releases',
  {
    id: text('id').primaryKey(),
    templateId: text('template_id').notNull(),
    version: text('version').notNull(),
    hash: text('hash').notNull(),
    docJson: text('doc_json').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('template_releases_version_idx').on(t.templateId, t.version)],
)
export type TemplateReleaseRow = typeof templateReleases.$inferSelect

/** One installed copy: creator release and learner values kept apart in one JSON value. */
export const templateInstalls = table('template_installs', {
  id: text('id').primaryKey(),
  templateId: text('template_id').notNull(),
  version: text('version').notNull(),
  installJson: text('install_json').notNull(),
  installedAt: integer('installed_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})
export type TemplateInstallRow = typeof templateInstalls.$inferSelect

/** What each applied update did. */
export const templateInstallUpdates = table(
  'template_install_updates',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    installId: text('install_id').notNull(),
    fromVersion: text('from_version').notNull(),
    toVersion: text('to_version').notNull(),
    appliedAt: integer('applied_at').notNull(),
    conflictsJson: text('conflicts_json').notNull(),
  },
  (t) => [index('template_install_updates_install_idx').on(t.installId, t.appliedAt)],
)
export type TemplateInstallUpdateRow = typeof templateInstallUpdates.$inferSelect

/**
 * Study days (migration 186, spec 19 file 04). One row per learner-zone study day: planned, done, reviews and
 * what the learner did with the close-out. Syncs by the unique `day` key, last write wins on `updatedAt`.
 */
export const studyDays = table(
  'study_days',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    day: text('day').notNull(),
    plannedMinutes: integer('planned_minutes').notNull().default(0),
    doneMinutes: integer('done_minutes').notNull().default(0),
    reviewsDone: integer('reviews_done').notNull().default(0),
    closeStatus: text('close_status'), // 'closed' | 'skipped' | null
    closePrompt: text('close_prompt'),
    closeAnswer: text('close_answer'),
    closedAt: text('closed_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('study_days_day_uq').on(t.day)],
)
export type StudyDayRow = typeof studyDays.$inferSelect

/**
 * Design marketplace catalog (migration 205, lane L11b, spec 07 MKT-300 to MKT-303).
 *
 * Listings the learner published on this device or imported as a listing pack. Built-in palettes are not
 * rows: they are code and are merged into the catalog at read time. `doc` is a validated `lhdesign` document
 * and `version` rises by one on every publish whose content changed. Device-local (sync skip list).
 */
export const marketplaceListings = table(
  'marketplace_listings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    listingId: text('listing_id').notNull(),
    version: integer('version').notNull().default(1),
    /**
     * The publisher's own major for the current version (MKT-903 rule 3). The counter above never
     * carries one, so this is the only thing a major decision can be read from.
     */
    major: integer('major').notNull().default(1),
    /** 'own' (published here) or 'imported' (a listing pack from someone else). */
    source: text('source').$type<'own' | 'imported'>().notNull().default('own'),
    doc: text('doc', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    publishedAt: text('published_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    /** Unpublished listings stay as rows so an install keeps its origin; they leave the catalog. */
    withdrawnAt: text('withdrawn_at'),
  },
  (t) => [uniqueIndex('marketplace_listings_listing_uq').on(t.listingId)],
)

/** What this device installed from the catalog (MKT-302): origin, version, edit fingerprint, install count. */
export const marketplaceInstalls = table(
  'marketplace_installs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    listingId: text('listing_id').notNull(),
    designId: text('design_id').notNull(),
    version: integer('version').notNull(),
    /** The major this device installed; the queue compares it with the listing's (MKT-903 rule 3). */
    major: integer('major').notNull().default(1),
    fingerprint: text('fingerprint').notNull(),
    /** Total installs of this listing on this device, kept across removals. */
    installs: integer('installs').notNull().default(1),
    /** Set when the learner removed the install; the row stays for the install count. */
    removedAt: text('removed_at'),
    installedAt: text('installed_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('marketplace_installs_listing_uq').on(t.listingId)],
)

/** Up to three prior versions of an installed design for rollback (MKT-302 rule 4). */
export const designVersions = table(
  'design_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    designId: text('design_id').notNull(),
    version: integer('version').notNull(),
    doc: text('doc', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    savedAt: text('saved_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('design_versions_design_version_uq').on(t.designId, t.version)],
)

/**
 * Page designer layouts (migration 207, lane L11b, spec 06.01 DSG-001.4 and DSG-007). One row per saved
 * `LayoutDoc` (a dashboard or a page layout). The document is validated by core before it is written. Syncs by
 * `layout_id`; removal archives (sync has no tombstones). The layout a device shows is a per-device setting.
 */
export const designerLayouts = table(
  'designer_layouts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    layoutId: text('layout_id').notNull(),
    name: text('name').notNull(),
    surface: text('surface').$type<'dashboard' | 'page'>().notNull(),
    doc: text('doc', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    /** Display order in the switcher. */
    position: integer('position').notNull().default(0),
    archivedAt: text('archived_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('designer_layouts_layout_id_uq').on(t.layoutId),
    index('designer_layouts_surface_idx').on(t.surface, t.position),
  ],
)

/**
 * Saved widget presets (spec 06.06 DSG-506, migration 295). Synced by `preset_id`: a preset is the
 * learner's own saved configuration, so it should follow them between devices. Archived rows stay so
 * a multi-device merge cannot resurrect a preset that was removed on purpose.
 */
export const widgetPresets = table(
  'widget_presets',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    presetId: text('preset_id').notNull(),
    name: text('name').notNull(),
    widget: text('widget').notNull(),
    config: text('config', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    /** Display order in the catalog's preset list. */
    position: integer('position').notNull().default(0),
    archivedAt: text('archived_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('widget_presets_preset_id_uq').on(t.presetId),
    index('widget_presets_widget_idx').on(t.widget, t.position),
  ],
)
export type WidgetPresetRow = typeof widgetPresets.$inferSelect

/**
 * Marketplace reports (spec 07.03 MKT-202, migration 296). Synced by `report_id`; one row per
 * (item, reporter key), so one key counts once per item however many times it asks.
 */
export const libraryReports = table(
  'library_reports',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    reportId: text('report_id').notNull(),
    itemId: text('item_id').notNull(),
    reporterKey: text('reporter_key').notNull(),
    reason: text('reason').notNull(),
    note: text('note'),
    /** 1 when the reporter had installed or opened the item before reporting. */
    engaged: integer('engaged').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('library_reports_report_id_uq').on(t.reportId),
    uniqueIndex('library_reports_one_per_key_uq').on(t.itemId, t.reporterKey),
    index('library_reports_item_idx').on(t.itemId, t.createdAt),
  ],
)
export type LibraryReportRow = typeof libraryReports.$inferSelect

/**
 * Marketplace moderation actions (spec 07.03 MKT-202 and MKT-205, migration 297): every review
 * decision and the appeal that followed it, kept for a year for audit.
 */
export const libraryActions = table(
  'library_actions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    actionId: text('action_id').notNull(),
    itemId: text('item_id').notNull(),
    action: text('action').notNull(),
    reason: text('reason'),
    note: text('note'),
    reviewer: text('reviewer').notNull(),
    appealOf: text('appeal_of'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('library_actions_action_id_uq').on(t.actionId),
    index('library_actions_item_idx').on(t.itemId, t.createdAt),
  ],
)
export type LibraryActionRow = typeof libraryActions.$inferSelect

/**
 * The marketplace moderator allowlist (spec 07.03 MKT-202, migration 504).
 *
 * `marketplace.moderate` is an allowlist-only capability (workspace rule 11): no role holds it, so a
 * fresh install starts with nobody able to hide, remove or take anything down. One row here is one
 * person who can, keyed by the session actor id that moderation decisions are recorded against, and
 * deleting the row takes the grant back.
 */
export const marketplaceModerators = table(
  'marketplace_moderators',
  {
    userKey: text('user_key').primaryKey(),
    grantedAt: text('granted_at').notNull(),
    /** Why this person is on the list. Kept for the audit read, never shown in the queue. */
    note: text('note'),
  },
  (t) => [index('marketplace_moderators_granted_idx').on(t.grantedAt)],
)
export type MarketplaceModeratorRow = typeof marketplaceModerators.$inferSelect

// ─── Owner identity and pairing (migration 187, lane L5) ─────────────────────

/**
 * The one paired owner of this install. At most one row: `singleton` is a fixed key with a unique
 * index, so a second owner cannot be inserted even by a racing request. Device-local (sync.ts
 * SKIP_TABLES): an owner on one device is not an owner on another.
 */
export const ownerIdentity = table(
  'owner_identity',
  {
    id: text('id').primaryKey(),
    singleton: integer('singleton').notNull().default(1),
    /** The actor every session and key of this owner resolves to. */
    actorId: text('actor_id').notNull(),
    /** 'fresh' | 'adopt': whether an existing actor id was adopted, named by the issuer. */
    ownerMode: text('owner_mode').$type<'fresh' | 'adopt'>().notNull(),
    pairingId: text('pairing_id').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('owner_identity_singleton_uq').on(t.singleton)],
)
export type OwnerIdentityRow = typeof ownerIdentity.$inferSelect

/** One-time pairing secrets, by hash only. Device-local. */
export const ownerPairings = table(
  'owner_pairings',
  {
    id: text('id').primaryKey(),
    codeHash: text('code_hash').notNull(),
    createdAt: text('created_at').notNull(),
    expiresAt: text('expires_at').notNull(),
    consumedAt: text('consumed_at'),
    ownerMode: text('owner_mode').$type<'fresh' | 'adopt' | 'device'>().notNull(),
    /** The actor id to adopt when `ownerMode` is 'adopt'; null for a fresh owner. */
    adoptActorId: text('adopt_actor_id'),
    issuedVia: text('issued_via').$type<'cli' | 'native_setup'>().notNull(),
  },
  (t) => [uniqueIndex('owner_pairings_code_hash_uq').on(t.codeHash)],
)
export type OwnerPairingRow = typeof ownerPairings.$inferSelect

/** Failed pairing presentations, kept for the global lockout. Device-local. */
export const ownerPairingFailures = table(
  'owner_pairing_failures',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    at: integer('at').notNull(),
  },
  (t) => [index('owner_pairing_failures_at_idx').on(t.at)],
)

// ─── Exam system profiles (spec 24/01 ARE-001) ─────────────────────────────

/**
 * One regional exam format as data: sections, timing, mix, scoring and pass
 * rule in `config`. `version` always matches the newest row in
 * `exam_profile_versions`, so an attempt can point at the exact paper it was
 * sat under. Archived, never deleted, while attempts reference it.
 */
export const examProfiles = table(
  'exam_profiles',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The workspace this profile belongs to. Every read and write names it. */
    workspaceId: text('workspace_id').notNull().default('local'),
    nameEn: text('name_en').notNull(),
    nameAr: text('name_ar').notNull(),
    /** Free text on purpose: a new region never needs a code change. */
    regionTag: text('region_tag').notNull().default('any'),
    language: text('language').$type<'en' | 'ar'>().notNull().default('ar'),
    /** Where the numbers came from; presets say they are placeholders. */
    sourceNote: text('source_note').notNull().default(''),
    config: text('config', { mode: 'json' }).$type<ExamProfileConfig>().notNull(),
    version: integer('version').notNull().default(1),
    origin: text('origin').$type<'user' | 'preset'>().notNull().default('user'),
    presetId: text('preset_id'),
    archivedAt: text('archived_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('exam_profiles_archived_idx').on(t.archivedAt),
    index('exam_profiles_workspace_idx').on(t.workspaceId, t.archivedAt),
  ],
)
export type ExamProfileRow = typeof examProfiles.$inferSelect

/** Append-only snapshots: one row per saved version of a profile (ARE-006). */
export const examProfileVersions = table(
  'exam_profile_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    profileId: integer('profile_id')
      .notNull()
      .references(() => examProfiles.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    config: text('config', { mode: 'json' }).$type<ExamProfileConfig>().notNull(),
    /** FNV-1a of the canonical config, to tell a re-save from a real change. */
    hash: text('hash').notNull(),
    /** The question revisions this version was published with (ARE-210, migration 368). */
    questions: text('questions', { mode: 'json' })
      .$type<readonly ExamQuestionAtVersion[]>()
      .notNull()
      .default([]),
    /** The passages those questions read from, as they stood (ARE-129 rule 4). */
    passages: text('passages', { mode: 'json' })
      .$type<readonly ExamPassageAtVersion[]>()
      .notNull()
      .default([]),
    /** The author's line for this publish; empty is allowed (ARE-210 rule 2). */
    changelog: text('changelog').notNull().default(''),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('exam_profile_versions_profile_version_uq').on(t.profileId, t.version)],
)

/**
 * One sitting of a profile. The paper, the profile config and the section
 * order are stored with the attempt, so a resumed run and a later review see
 * exactly what was asked and how it was scored, whatever the profile says
 * today.
 */
export const examAttempts = table(
  'exam_attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The workspace this sitting belongs to, taken from the profile it was opened against. */
    workspaceId: text('workspace_id').notNull().default('local'),
    profileId: integer('profile_id')
      .notNull()
      .references(() => examProfiles.id),
    /** The profile version this sitting was assembled from. */
    profileVersion: integer('profile_version').notNull(),
    configSnapshot: text('config_snapshot', { mode: 'json' }).$type<ExamProfileConfig>().notNull(),
    paper: text('paper', { mode: 'json' }).$type<ExamPaper>().notNull(),
    answers: text('answers', { mode: 'json' }).$type<ExamAnswerRecord[]>().notNull().default([]),
    status: text('status')
      .$type<'running' | 'submitted' | 'expired'>()
      .notNull()
      .default('running'),
    /** Server-anchored instants (ARE-003 rule 4, ARE-026). */
    startedAt: text('started_at').notNull(),
    endsAt: text('ends_at').notNull(),
    submittedAt: text('submitted_at'),
    /** Grading lifecycle (ARE-040): submitted, grading, graded, grading_failed. */
    gradingState: text('grading_state').notNull().default('submitted'),
    /** When the newest result version was written; null until a run finished. */
    gradedAt: text('graded_at'),
    /** The failure that left the attempt regradeable, for the retry path. */
    gradingError: text('grading_error'),
    /** The diacritics policy the sitting was graded under; null for sittings closed before it was stored. */
    diacriticsPolicy: text('diacritics_policy').$type<ExamDiacriticsPolicy>(),
    score: text('score', { mode: 'json' }).$type<PaperScore | null>(),
    passed: integer('passed', { mode: 'boolean' }),
    bandNameEn: text('band_name_en'),
    bandNameAr: text('band_name_ar'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('exam_attempts_profile_idx').on(t.profileId),
    index('exam_attempts_status_idx').on(t.status),
    index('exam_attempts_workspace_profile_idx').on(t.workspaceId, t.profileId),
    index('exam_attempts_workspace_status_idx').on(t.workspaceId, t.status),
  ],
)
export type ExamAttemptRow = typeof examAttempts.$inferSelect

// ─── Regional calendars and exam dates (spec 24/06 ARE-080, ARE-081) ───────

/**
 * An academic year as data: terms, breaks and exam windows, entered by the
 * learner or shared by a workspace. The app ships no national calendar data
 * (ARE-081 rule 2), so every row here came from a person. `version` matches
 * the newest snapshot in `academic_calendar_versions`, so a plan anchored to
 * a period survives an edit (ARE-081 rule 4).
 */
export const academicCalendars = table('academic_calendars', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  nameEn: text('name_en').notNull(),
  nameAr: text('name_ar').notNull(),
  /** Free text chosen by the author, never an enum (ARE-081 rule 1). */
  regionTag: text('region_tag').notNull().default('any'),
  sourceNote: text('source_note').notNull().default(''),
  version: integer('version').notNull().default(1),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** One named period of a calendar, ordered by `position`. */
export const academicPeriods = table(
  'academic_periods',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    calendarId: integer('calendar_id')
      .notNull()
      .references(() => academicCalendars.id, { onDelete: 'cascade' }),
    nameEn: text('name_en').notNull(),
    nameAr: text('name_ar').notNull(),
    /** ISO day keys, inclusive. */
    startDate: text('start_date').notNull(),
    endDate: text('end_date').notNull(),
    position: integer('position').notNull().default(0),
  },
  (t) => [index('academic_periods_calendar_idx').on(t.calendarId)],
)

/** Append-only snapshots: one row per saved version of a calendar (ARE-081 rule 4). */
export const academicCalendarVersions = table(
  'academic_calendar_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    calendarId: integer('calendar_id')
      .notNull()
      .references(() => academicCalendars.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    periods: text('periods', { mode: 'json' }).$type<AcademicPeriodDraft[]>().notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('academic_calendar_versions_calendar_version_uq').on(t.calendarId, t.version),
  ],
)

// ─── Capture: saved searches (L6, spec 17.22 QRY-001, migration 229) ────────

/**
 * One saved search per case-insensitive name (rule 2 caps names at 60 characters, enforced by the
 * core rules before a row is written). A row stores the typed query string and nothing else, never
 * results (rule 1), so deleting a row deletes no captures (rule 5). `nameKey` is the lowercased
 * name: it backs the unique index and the sync natural key `name:<lowercase>` so the same saved
 * search merges across devices (rule 6). `updatedAt` is the last-write-wins clock.
 */
export const savedSearches = table(
  'saved_searches',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    /** Lowercased name: the uniqueness and sync-merge key. */
    nameKey: text('name_key').notNull(),
    query: text('query').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    /** Tombstone: set when the search is deleted, so sync carries the deletion across devices. */
    deletedAt: text('deleted_at'),
    /** Where the query runs: all, shared or mine (spec 09 COL-125 rule 1). Never the results. */
    scope: text('scope').notNull().default('all'),
  },
  // Partial: only live rows hold the name, so a tombstoned search's name can be saved again.
  (t) => [
    uniqueIndex('saved_searches_name_key_uq')
      .on(t.nameKey)
      .where(sql`"deleted_at" IS NULL`),
  ],
)
export type SavedSearchRow = typeof savedSearches.$inferSelect

// ─── Capture: inbox rules (L6, spec 17.25 RLS-001/002, migration 230) ───────

/**
 * One inbox rule per row, keyed by `ruleKey` (the core rule id, `rule_<n>`): the unique index and
 * the sync natural key `rule:<ruleKey>` let the same rule merge across devices (RLS-002 rule 6).
 * `position` is the list order, which is the run order (RLS-001 rule 4). A rule is one condition
 * and one action; the allowed values are the core `RuleConditionType` and `RuleActionType` unions.
 */
export const captureRules = table(
  'capture_rules',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The core rule id; the uniqueness and sync-merge key. */
    ruleKey: text('rule_key').notNull(),
    conditionType: text('condition_type').notNull(), // 'source' | 'contains' | 'has-tag'
    conditionValue: text('condition_value').notNull(),
    actionType: text('action_type').notNull(), // 'add-tag' | 'file-to-course' | 'pin'
    actionValue: text('action_value').notNull().default(''),
    /** Paused rules stay listed and do nothing (RLS-002 rule 5). */
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
    position: integer('position').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    /** Tombstone: set when the rule is deleted, so sync carries the deletion across devices. */
    deletedAt: text('deleted_at'),
  },
  // Partial: only live rows hold the key, so a tombstoned rule's key can be recreated.
  (t) => [
    uniqueIndex('capture_rules_rule_key_uq')
      .on(t.ruleKey)
      .where(sql`"deleted_at" IS NULL`),
  ],
)
export type CaptureRuleRow = typeof captureRules.$inferSelect

/**
 * The rule application log (RLS-002 rules 3 and 4): the newest 100 entries device-wide, each with
 * the before-state of the one field its action changed, so undo restores exactly the last run of
 * one rule and never a later rule's work. Device-local audit: the integrator adds this table to
 * the sync SKIP list (undo of a remote device makes no sense here).
 */
export const captureRuleLog = table(
  'capture_rule_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    captureId: integer('capture_id').notNull(),
    ruleKey: text('rule_key').notNull(),
    actionType: text('action_type').notNull(),
    actionValue: text('action_value').notNull().default(''),
    tagsBefore: text('tags_before', { mode: 'json' }).$type<string[]>(),
    courseBefore: text('course_before'),
    pinnedBefore: integer('pinned_before', { mode: 'boolean' }),
    appliedAt: text('applied_at').notNull(),
    /** All entries of one run share this stamp; undo selects the rule's newest runId. */
    runId: text('run_id').notNull(),
  },
  (t) => [index('capture_rule_log_capture_idx').on(t.captureId)],
)
export type CaptureRuleLogRow = typeof captureRuleLog.$inferSelect

/**
 * Source library (migration 524, spec 17.29 REF-001). One row per document, link or book that
 * captures come from. `urlKey` is the core `urlKey` of `url`, kept for duplicate detection.
 */
export const captureSources = table('capture_sources', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  kind: text('kind').notNull().default('web'), // 'web' | 'book' | 'article' | 'document'
  title: text('title').notNull(),
  authors: text('authors', { mode: 'json' }).$type<string[]>(),
  year: integer('year'),
  url: text('url'),
  urlKey: text('url_key'),
  publisher: text('publisher'),
  container: text('container'),
  doi: text('doi'),
  isbn: text('isbn'),
  pages: text('pages'),
  captureIds: text('capture_ids', { mode: 'json' }).$type<number[]>(),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  /** Tombstone so sync carries the deletion. */
  deletedAt: text('deleted_at'),
})
export type CaptureSourceRow = typeof captureSources.$inferSelect

/** Merge audit (migration 524, spec 17.26 MSC-001): the core MergeRecord as JSON, so undo needs nothing else. */
export const captureMerges = table(
  'capture_merges',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    mergeKey: text('merge_key').notNull(),
    record: text('record', { mode: 'json' }).$type<MergeRecord>().notNull(),
    /** The note the merge produced; undo removes it. */
    noteId: integer('note_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    undoneAt: text('undone_at'),
  },
  (t) => [uniqueIndex('capture_merges_key_uq').on(t.mergeKey)],
)
export type CaptureMergeRow = typeof captureMerges.$inferSelect
/**
 * Saved graph filters (spec 05.22 KNW-360 data). Scope is personal or workspace; the filter model
 * itself lives in `@learning-hub/core/knowledge-graph/filter`. Added by lane 7, migration 193.
 */
export const graphFilters = table('graph_filters', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull(),
  name: text('name').notNull(),
  filterJson: text('filter_json', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
  scope: text('scope').$type<'personal' | 'workspace'>().notNull().default('personal'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})
export type GraphFilterRow = typeof graphFilters.$inferSelect

/**
 * Saved graph views (spec 05.22 KNW-363/364 data): filter, groups, depth, direction, display
 * options and the layout seed - never node positions. One preset can be the default for the graph
 * view and one for the local graph, per owner and workspace. Added by lane 7, migration 193.
 */
export const graphPresets = table(
  'graph_presets',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    ownerId: text('owner_id').notNull(),
    name: text('name').notNull(),
    filterJson: text('filter_json', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    groupsJson: text('groups_json', { mode: 'json' }).$type<unknown[]>().notNull(),
    depth: integer('depth').notNull().default(2),
    direction: text('direction').$type<'in' | 'out' | 'both'>().notNull().default('both'),
    displayJson: text('display_json', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    layoutSeed: text('layout_seed'),
    scope: text('scope').$type<'personal' | 'workspace'>().notNull().default('personal'),
    isDefaultGraph: integer('is_default_graph', { mode: 'boolean' }).notNull().default(false),
    isDefaultLocal: integer('is_default_local', { mode: 'boolean' }).notNull().default(false),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [
    // KNW-363 rule 2: names are unique per person.
    uniqueIndex('graph_presets_owner_name_uq').on(t.ownerId, t.name),
    index('graph_presets_workspace_idx').on(t.workspaceId, t.ownerId),
  ],
)
export type GraphPresetRow = typeof graphPresets.$inferSelect

/**
 * Canvas views (migration 195, spec 05.46 KNW-593): a saved position and
 * zoom with a name, shared with the board (rule 5). Synced with its
 * canvas; the natural key is (canvas_id, name), and updatedAt/deletedAt
 * order the sync. At most 20 views per canvas, names 1-40 characters,
 * unique per canvas (repo enforces).
 */
export const canvasViews = table(
  'canvas_views',
  {
    id: text('id').primaryKey(),
    canvasId: integer('canvas_id')
      .notNull()
      .references(() => canvases.id),
    name: text('name').notNull(),
    x: real('x').notNull(),
    y: real('y').notNull(),
    zoom: real('zoom').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    // Live rows only: a soft-deleted view never blocks reusing its name.
    // Migration 195 drop-then-creates the same predicate on existing databases.
    uniqueIndex('canvas_views_canvas_name_uq')
      .on(t.canvasId, t.name)
      .where(sql`deleted_at IS NULL`),
  ],
)
export type CanvasViewRow = typeof canvasViews.$inferSelect

/**
 * Tag registry (spec 04.02 PGS-050, migration 196): one row per distinct tag
 * name across inline `#tag` text, page tag properties and database
 * multi-select tags. `nameNormalized` is the uniqueness and sync natural key
 * (case folded, Arabic variants folded); `displayName` keeps the user's exact
 * characters. The unique index is partial in the migration (live rows only);
 * schema-ddl drops WHERE clauses, so the migration replaces the full index
 * this declaration produces. Deletes are tombstones (`deletedAt`) so sync can
 * carry them, and `updatedAt` is the last-write-wins clock.
 */
export const tags = table(
  'tags',
  {
    id: text('id').primaryKey(),
    nameNormalized: text('name_normalized').notNull(),
    displayName: text('display_name').notNull(),
    color: text('color'),
    description: text('description'),
    parentId: text('parent_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('tags_name_normalized_uq').on(t.nameNormalized),
    index('tags_parent_idx').on(t.parentId),
  ],
)
export type TagRow = typeof tags.$inferSelect

/**
 * One row per tag usage on a target (card, quote, idea, quick capture, and
 * later page blocks). The natural key is (tagId, targetKind, targetId),
 * unique over live rows only (migration 196). Tombstoned with the same sync
 * rules as the registry itself.
 */
export const tagLinks = table(
  'tag_links',
  {
    id: text('id').primaryKey(),
    tagId: text('tag_id').notNull(),
    targetKind: text('target_kind').notNull(),
    targetId: text('target_id').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('tag_links_natural_uq').on(t.tagId, t.targetKind, t.targetId),
    index('tag_links_target_idx').on(t.targetKind, t.targetId),
  ],
)
export type TagLinkRow = typeof tagLinks.$inferSelect

/**
 * Paired devices (migration 241, spec 26). One row per peer install this device paired with. Device-local:
 * on the sync skip list. A paired device is a sync peer, never an owner.
 */
export const pairedDevices = table(
  'paired_devices',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    deviceId: text('device_id').notNull(),
    name: text('name').notNull(),
    platform: text('platform').notNull(),
    appVersion: text('app_version').notNull(),
    fingerprint: text('fingerprint').notNull(),
    pairedAt: text('paired_at').notNull(),
    lastSeenAt: text('last_seen_at'),
    revokedAt: text('revoked_at'),
  },
  (t) => [uniqueIndex('paired_devices_device_uq').on(t.deviceId)],
)
export type PairedDeviceRow = typeof pairedDevices.$inferSelect

/**
 * Journal privacy (migration 332, spec 33.05 JRA-503): one row, id 1. `searchEnabled` is false until the
 * person opts in; while false, journal text stays out of global search, embeddings and MCP search.
 * Device-local (sync skip list).
 */
export const journalPrivacy = table('journal_privacy', {
  id: integer('id').primaryKey(),
  searchEnabled: integer('search_enabled', { mode: 'boolean' }).notNull().default(false),
  noticeSeen: integer('notice_seen', { mode: 'boolean' }).notNull().default(false),
  updatedAt: text('updated_at').notNull(),
})
export type JournalPrivacyRow = typeof journalPrivacy.$inferSelect

/**
 * Plan-change requests (migration 319, spec 15.36 PLC-001 to PLC-003): a member asks the owner for a bigger
 * plan because a limit bit. One open row per member per limit (partial unique index). The decision keeps the
 * price facts as the owner saw them. A request is a hosted workspace record, so it sits on the sync skip list.
 */
export const planChangeRequests = table(
  'plan_change_requests',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    memberId: text('member_id').notNull(),
    limitKey: text('limit_key').notNull(),
    reason: text('reason').notNull(),
    planTo: text('plan_to').notNull(),
    state: text('state').$type<'open' | 'approved' | 'declined' | 'expired' | 'moot'>().notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    expiresAt: text('expires_at').notNull(),
    decidedBy: text('decided_by'),
    decidedAt: text('decided_at'),
    decisionNote: text('decision_note'),
    decisionFacts: text('decision_facts', { mode: 'json' }).$type<unknown>(),
  },
  (t) => [
    index('plan_change_requests_ws_idx').on(t.workspaceId, t.createdAt),
    uniqueIndex('plan_change_requests_open_uq')
      .on(t.workspaceId, t.memberId, t.limitKey)
      .where(sql`"state" = 'open'`),
  ],
)
export type PlanChangeRequestRow = typeof planChangeRequests.$inferSelect
/**
 * Mention ignores (migration 289, spec 05 KNW-311): an unlinked mention the person chose to hide,
 * by one text (`match`) or for every match of the target on the page (`target`).
 */
export const mentionIgnores = table(
  'mention_ignores',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    sourcePageId: text('source_page_id').notNull(),
    targetPageId: text('target_page_id').notNull(),
    scope: text('scope').$type<'match' | 'target'>().notNull(),
    matchText: text('match_text').notNull().default(''),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('mention_ignores_uq').on(
      t.workspaceId,
      t.sourcePageId,
      t.targetPageId,
      t.scope,
      t.matchText,
    ),
    index('mention_ignores_source_idx').on(t.workspaceId, t.sourcePageId),
  ],
)
export type MentionIgnoreRow = typeof mentionIgnores.$inferSelect

/** The last vault link report of a workspace (migration 290, spec 05 KNW-160 rule 5). A cache. */
export const linkStatsCache = table('link_stats_cache', {
  workspaceId: text('workspace_id').primaryKey(),
  payload: text('payload').notNull(),
  indexBuiltAt: integer('index_built_at'),
  computedAt: integer('computed_at').notNull(),
})
export type LinkStatsCacheRow = typeof linkStatsCache.$inferSelect

/**
 * Link events (migration 194, spec 05.23 KNW-370): one row per link add
 * or remove in a workspace, written in the same transaction as the link
 * write (rule 5). Ids only, never link text (rule 6). Local-only: the
 * log is excluded from sync, the public API and published pages
 * (rule 7); account deletion replaces the actor (rule 8).
 */
export const linkEvents = table(
  'link_events',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    sourceId: text('source_id').notNull(),
    targetId: text('target_id'),
    kind: text('kind').$type<'add' | 'remove'>().notNull(),
    actorId: text('actor_id').notNull(),
    createdAt: integer('created_at').notNull(),
    backfilled: integer('backfilled', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [
    index('link_events_workspace_time_idx').on(t.workspaceId, t.createdAt),
    index('link_events_source_idx').on(t.sourceId),
  ],
)
export type LinkEventRow = typeof linkEvents.$inferSelect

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
 * the removal cannot disagree. Content written under an epoch cannot be opened by a wrap from an
 * older one, which is what makes a removal a revocation rather than a bookkeeping entry.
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
 * One wrapped copy of a workspace vault key (migration 616, spec 27 ENC-294): per custodian and device,
 * with the epoch it was made under. The service stores wraps and never a usable copy of the key, so it
 * can delete a wrap but cannot open one. A removal deletes the removed person's wraps and moves
 * everyone else onto the new epoch.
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
// ─── Site block list and scene catalog (lane A6, spec 08 and 37) ────────────
// The block list is what the user maintains by hand outside a lock; the lock's
// allowlist stays the frozen authority while a session runs (LOK-101
// extension). Entries are stored normalized, so matching is a pure core
// function and never depends on what was typed.

/** One domain the user does not want to open (LOK-101 extension). */
export const focusBlocklist = table(
  'focus_blocklist',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** Normalized hostname, never a URL (parseBlockEntry). */
    pattern: text('pattern').notNull(),
    /** `suffix` covers subdomains, `host` is the exact hostname. */
    scope: text('scope').$type<'host' | 'suffix'>().notNull().default('suffix'),
    /** Optional note the blocked page shows back to the user. */
    note: text('note'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('focus_blocklist_pattern_uq').on(t.pattern, t.scope)],
)
export type FocusBlocklistRow = typeof focusBlocklist.$inferSelect

/**
 * How often each blocked host was actually attempted. One row per host, so a
 * list of five hundred entries still reads in one query and the editor can put
 * the sites that cost the most time at the top.
 */
export const focusBlocklistHits = table(
  'focus_blocklist_hits',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The host that was attempted (normalized). */
    host: text('host').notNull(),
    /** The entry that blocked it, when one matched. */
    pattern: text('pattern'),
    /** Attempts counted so far. */
    hits: integer('hits').notNull().default(0),
    firstHitAt: text('first_hit_at').notNull(),
    lastHitAt: text('last_hit_at').notNull(),
  },
  (t) => [uniqueIndex('focus_blocklist_hits_host_uq').on(t.host)],
)
export type FocusBlocklistHitRow = typeof focusBlocklistHits.$inferSelect

/**
 * Append-only log of navigation decisions taken outside the extension worker
 * (web and native surfaces). The extension keeps its own friction rows; this
 * table is what makes a server-side decision auditable after the fact (LOK-703
 * adjacent), and it is never updated or deleted.
 */
export const focusNavigationDecisions = table(
  'focus_navigation_decisions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    host: text('host').notNull(),
    outcome: text('outcome').$type<'allow' | 'block'>().notNull(),
    reason: text('reason').notNull(),
    /** The block list entry responsible, when the block list decided. */
    pattern: text('pattern'),
    /** Which surface asked: web, extension or native. */
    source: text('source').notNull().default('web'),
    decidedAt: text('decided_at').notNull(),
  },
  (t) => [index('focus_navigation_decisions_time_idx').on(t.decidedAt)],
)
export type FocusNavigationDecisionRow = typeof focusNavigationDecisions.$inferSelect

/**
 * The scene a part of the day opens (AMB-1203). One row per slot, so moving a
 * boundary or clearing a slot is a single upsert rather than a document edit.
 */
export const sceneSlots = table(
  'scene_slots',
  {
    slot: text('slot').primaryKey(),
    sceneId: text('scene_id'),
    /** Minutes from local midnight where the slot starts (AMB-1203 rule 1). */
    startMinute: integer('start_minute').notNull().default(360),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('scene_slots_scene_idx').on(t.sceneId)],
)
export type SceneSlotRow = typeof sceneSlots.$inferSelect

/**
 * Which scenes the list leaves out (spec 08 AMB-14100). A preference about the
 * list, not a property of the scene, so it lives beside the scene row rather
 * than inside the shareable scene document. One row per scene; `updatedAt` is
 * what makes the last write win across devices (AMB-14103).
 */
export const scenePrefs = table(
  'scene_prefs',
  {
    sceneId: text('scene_id').primaryKey(),
    hidden: integer('hidden', { mode: 'boolean' }).notNull().default(false),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('scene_prefs_hidden_idx').on(t.hidden)],
)
export type ScenePrefRow = typeof scenePrefs.$inferSelect

/**
 * Saved mixer presets (AMB-103). Channels only — never the background or the
 * timer — so one preset applies across scenes. `sceneId` records the scene the
 * preset was captured from, for the "used in" line; it is not a foreign key,
 * because deleting a scene must not delete the preset.
 */
export const mixerPresets = table(
  'mixer_presets',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    channels: text('channels', { mode: 'json' })
      .$type<{ sound: string; volume: number; on: boolean; pan?: number; seed?: number }[]>()
      .notNull(),
    sceneId: text('scene_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('mixer_presets_created_idx').on(t.createdAt)],
)
export type MixerPresetRow = typeof mixerPresets.$inferSelect

/** Installed designer template packs (spec 06.05 DSG-400, migration 298). */
export const templatePacks = table(
  'template_packs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    packId: text('pack_id').notNull(),
    version: integer('version').notNull(),
    installedAt: text('installed_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('template_packs_pack_id_uq').on(t.packId)],
)

export type TemplatePackRow = typeof templatePacks.$inferSelect

/** Items a pack created, with the local id each became (spec 06.05 DSG-400, migration 298). */
export const templatePackItems = table(
  'template_pack_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    packId: text('pack_id').notNull(),
    itemId: text('item_id').notNull(),
    localId: text('local_id').notNull(),
    kind: text('kind').notNull(),
    direction: text('direction').notNull().default('ltr'),
    installedVersion: integer('installed_version').notNull(),
    /** 1 once the user edits the item, which makes an update skip it. */
    editedSinceInstall: integer('edited_since_install').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('template_pack_items_pack_item_uq').on(t.packId, t.itemId),
    index('template_pack_items_local_idx').on(t.localId),
  ],
)

// ─────────────────────────────────────────────────────────────────────────────
// Lane B4 — spec 39 file 08 (APT-801): analogy and apprenticeship progress.
// Additive block. One row per suite, device-local: the studios used to keep all
// of this in React state, so a reload lost the trace, the answers, the unlocked
// principles and the last scores. Migration 265 creates the same table on older
// databases. Do not extend this block with other lanes' tables.
// ─────────────────────────────────────────────────────────────────────────────
export const analogyProgress = table(
  'analogy_progress',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The suite the learner last worked on (an analogy suite or an apprenticeship path). */
    suiteId: text('suite_id').notNull(),
    /** Which studio wrote the row: 'analogy' or 'apprenticeship'. */
    surface: text('surface').notNull().default('analogy'),
    /** Renkl-Atkinson stage for the apprenticeship walkthrough, 1 to 6. */
    stage: integer('stage').notNull().default(1),
    /** The trace the learner was on, when the suite has traces. */
    traceId: text('trace_id'),
    /** Principle ids unlocked so far, in unlock order. */
    principleIds: text('principle_ids', { mode: 'json' }).$type<string[]>().notNull().default([]),
    /** Answers keyed by prompt or trace id, as the studio recorded them. */
    answers: text('answers', { mode: 'json' })
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    /** Last analogy-suite score (0 to 100), when that studio wrote the row. */
    analogyScore: integer('analogy_score'),
    /** Last apprenticeship composite score (0 to 100), when that studio wrote the row. */
    apprenticeshipScore: integer('apprenticeship_score'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('analogy_progress_suite_uq').on(t.suiteId)],
)
export type AnalogyProgressRow = typeof analogyProgress.$inferSelect
// ─── Offline exam packs (spec 24/07 ARE-086 to ARE-090) ─────────────────────

/**
 * One downloaded exam pack on this device: the sealed assembly (answer key
 * included; it is the offline grader's input), the profile config it was
 * built under and the download-time facts integrity reporting needs. A pack
 * runs its `profile_version` forever (ARE-090 rule 1). After a pack syncs,
 * its `paper` is emptied: the content deletes locally, the result stays
 * (ARE-088 rule 1).
 */
export const examPacks = table(
  'exam_packs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The workspace the pack was downloaded in, taken from its profile. */
    workspaceId: text('workspace_id').notNull().default('local'),
    profileId: integer('profile_id')
      .notNull()
      .references(() => examProfiles.id),
    profileVersion: integer('profile_version').notNull(),
    seed: integer('seed').notNull(),
    /** Null after sync: content deletes locally, the result stays (ARE-088 rule 1). */
    paper: text('paper', { mode: 'json' }).$type<ExamPaper | null>(),
    configSnapshot: text('config_snapshot', { mode: 'json' }).$type<ExamProfileConfig>().notNull(),
    downloadedAt: text('downloaded_at').notNull(),
    expiresAt: text('expires_at').notNull(),
    state: text('state').$type<ExamPackState>().notNull().default('downloaded'),
    sizeBytes: integer('size_bytes').notNull().default(0),
    /** Device clock skew recorded at download, server minus device ms (ARE-089 rule 1). */
    clockSkewMs: integer('clock_skew_ms').notNull().default(0),
    startedAt: text('started_at'),
    syncedAt: text('synced_at'),
  },
  (t) => [
    index('exam_packs_profile_idx').on(t.profileId),
    index('exam_packs_state_idx').on(t.state),
    index('exam_packs_workspace_idx').on(t.workspaceId, t.state),
  ],
)

/**
 * Vacation mode (spec 10.48 VAC-001): one row per holiday, with the day every deck comes back.
 * The decks are paused through `decks.paused_until`, so this table records the span only.
 */
export const vacations = table('vacations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  startedAt: integer('started_at').notNull(),
  returnDate: text('return_date').notNull(),
  endedAt: integer('ended_at'),
})
/**
 * Practice studio sessions (migration 337, specs 42 and 43). One row per sitting of retrieval practice
 * (free recall, pretest, interference) run under load and scaffolding controls. `owner_id` is the verified
 * principal's actor id, set by the route from the session and never read from a request body. The
 * requested controls are stored as sent; the evaluation is stored on completion. Device-local (sync.ts
 * SKIP_TABLES): a sitting belongs to the device it was done on.
 */
export const practiceStudioSessions = table(
  'practice_studio_sessions',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id').notNull(),
    studio: text('studio').$type<'free-recall' | 'pretest' | 'interference'>().notNull(),
    topic: text('topic').notNull(),
    controlsJson: text('controls_json').notNull(),
    status: text('status').$type<'active' | 'completed'>().notNull().default('active'),
    startedAt: text('started_at').notNull(),
    completedAt: text('completed_at'),
    evaluationJson: text('evaluation_json'),
  },
  (t) => [
    index('practice_studio_sessions_owner_started_idx').on(t.ownerId, t.startedAt),
    index('practice_studio_sessions_owner_studio_idx').on(t.ownerId, t.studio),
  ],
)
export type PracticeStudioSessionRow = typeof practiceStudioSessions.$inferSelect

/**
 * Practice studio attempts (migration 338). Append-only: one row per answered item, numbered in order inside
 * its session. There is no update and no delete in the repository, the same rule as `revlog`.
 */
export const practiceStudioAttempts = table(
  'practice_studio_attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sessionId: text('session_id')
      .notNull()
      .references(() => practiceStudioSessions.id, { onDelete: 'cascade' }),
    ownerId: text('owner_id').notNull(),
    seq: integer('seq').notNull(),
    itemKey: text('item_key').notNull(),
    score: real('score').notNull(),
    hintsUsed: integer('hints_used').notNull().default(0),
    latencyMs: integer('latency_ms').notNull(),
    confidence: real('confidence'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('practice_studio_attempts_session_seq_uq').on(t.sessionId, t.seq)],
)
export type PracticeStudioAttemptRow = typeof practiceStudioAttempts.$inferSelect

/**
 * Bookmarks (spec 04.02 PGS-051, migration 197): a bookmark stores a REF
 * (page id or URL today; the tag kind is one line away once the tag registry
 * lands), never a path, so a rename or move does not break it (rule 1).
 * Groups are named per user. `sortKey` is a fractional key so a drag reorder
 * writes one row and syncs as-is (rule 3). Both tables sync (integrator's
 * ruling): text ids, tombstones, `updatedAt` last-write-wins, partial unique
 * natural keys over live rows (bookmarks: workspace+user+kind+target; groups:
 * workspace+user+name) — see the migration for the drop-then-create-partial
 * pattern.
 */
export const bookmarkGroups = table(
  'bookmark_groups',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    userId: text('user_id').notNull(),
    name: text('name').notNull(),
    sortKey: text('sort_key').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [uniqueIndex('bookmark_groups_natural_uq').on(t.workspaceId, t.userId, t.name)],
)
export type BookmarkGroupRow = typeof bookmarkGroups.$inferSelect

export const bookmarks = table(
  'bookmarks',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    userId: text('user_id').notNull(),
    /** page | url — unknown kinds are refused at write with a 400. */
    kind: text('kind').notNull(),
    /** The ref: a page id or an https URL. Never a path. */
    target: text('target').notNull(),
    /** Display title; URL bookmarks store a snapshot (rule 4). */
    title: text('title').notNull(),
    groupId: text('group_id'),
    sortKey: text('sort_key').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('bookmarks_natural_uq').on(t.workspaceId, t.userId, t.kind, t.target),
    index('bookmarks_group_idx').on(t.groupId),
  ],
)
export type BookmarkRow = typeof bookmarks.$inferSelect

/**
 * Study sessions (migration 325, PLN-132). One row per sitting. `blockId` is the planner block it
 * started from (no foreign key, blocks live in another lane), null for a queue or unlinked start.
 * `minutes` is tracked work time only, breaks never count. `corrected` marks a time correction.
 * Soft delete through `deletedAt` so the audit rows stay readable. Device-local (sync.ts SKIP_TABLES).
 */
export const studySessions = table(
  'study_sessions',
  {
    id: text('id').primaryKey(),
    blockId: text('block_id'),
    courseId: integer('course_id'),
    deckId: integer('deck_id'),
    startedAt: text('started_at').notNull(),
    endedAt: text('ended_at'),
    plannedMinutes: integer('planned_minutes').notNull().default(0),
    minutes: integer('minutes').notNull().default(0),
    cardsDone: integer('cards_done').notNull().default(0),
    intervalCount: integer('interval_count').notNull().default(0),
    corrected: integer('corrected', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    index('study_sessions_started_idx').on(t.startedAt),
    index('study_sessions_block_idx').on(t.blockId),
  ],
)
export type StudySessionRow = typeof studySessions.$inferSelect

/** Audit row for a study time correction (migration 326, PLN-133). Append-only. Device-local. */
export const studySessionEdits = table(
  'study_session_edits',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sessionId: text('session_id').notNull(),
    beforeJson: text('before_json').notNull(),
    afterJson: text('after_json').notNull(),
    reason: text('reason').notNull(),
    note: text('note').notNull().default(''),
    at: text('at').notNull(),
  },
  (t) => [index('study_session_edits_session_idx').on(t.sessionId)],
)
export type StudySessionEditRow = typeof studySessionEdits.$inferSelect

/**
 * Course import runs (migration 349, spec 20.6 LMS-070): one row per confirmed bundle import.
 * It records which manifest was read, which course it became, how many units and lessons were
 * created, how many files the manifest did not name, the bundle's size and who confirmed it. The
 * row is written in the same transaction as the import, so a failed import leaves neither a course
 * nor a run record. Imported lessons are drafts: nothing here publishes a course.
 */
export const courseImports = table(
  'course_imports',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    manifestName: text('manifest_name').notNull(),
    /** The course row this import created or updated; null only if the course was removed later. */
    courseId: integer('course_id'),
    courseSlug: text('course_slug').notNull(),
    unitCount: integer('unit_count').notNull(),
    lessonCount: integer('lesson_count').notNull(),
    /** Files the bundle carried that the manifest did not name (LMS-070 rule 4). */
    skippedCount: integer('skipped_count').notNull().default(0),
    /** UTF-8 bytes of the whole bundle, the figure the 20 MB cap is checked against. */
    byteSize: integer('byte_size').notNull().default(0),
    /** The verified principal that confirmed the import; null on rows written before L5. */
    authorId: text('author_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('course_imports_created_idx').on(t.createdAt)],
)
export type CourseImportRow = typeof courseImports.$inferSelect

/**
 * Planned study blocks (migration 350, spec 19.2 PLN-110 and 19.24 PLN-323): one row per dated
 * study block the planner placed, so a plan is a week of real blocks rather than a weekly average.
 * Times are minutes from local midnight on `date` (the learner's own day key), which keeps a block
 * on the wall clock it was placed at across a DST change. `start_minute` is unique within a day, so
 * two blocks can never overlap; replacing a week is a delete-then-insert in one transaction.
 */
export const plannedBlocks = table(
  'planned_blocks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** Local day key, YYYY-MM-DD, in the learner's calendar zone. */
    date: text('date').notNull(),
    /**
     * The zone that produced `date` (spec 19, PLN-275). Recorded so a block is self-describing:
     * two devices that disagree about the day can be told apart without guessing.
     */
    planningZone: text('planning_zone'),
    /** The device's own offset when the block was made, in minutes east of UTC. Diagnostic only. */
    deviceOffsetMinutes: integer('device_offset_minutes'),
    startMinute: integer('start_minute').notNull(),
    endMinute: integer('end_minute').notNull(),
    minutes: integer('minutes').notNull(),
    /** Course the block serves; null for review or catch-all blocks. */
    courseId: integer('course_id'),
    /** Exam the block is planned toward, when the plan was built for one. */
    examId: integer('exam_id'),
    label: text('label').notNull(),
    /** Who placed it: 'study-plan' (the weekly template) or 'exam-prep' (a plan accepted for an exam). */
    source: text('source').notNull().default('study-plan'),
    /** How the block went (F13): null reads as planned; 'in-progress', 'done' and the like are set by write-back. */
    status: text('status'),
    /** Seconds banked on the block by a session that ended early. Null = none. */
    partialSeconds: integer('partial_seconds'),
    /** Seconds actually focused on the block. Null = none. */
    actualSeconds: integer('actual_seconds'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('planned_blocks_date_start_idx').on(t.date, t.startMinute)],
)
export type PlannedBlockRow = typeof plannedBlocks.$inferSelect

/**
 * Accepted exam plans (migration 351, spec 19.24 PLN-321): one row per exam whose review plan the
 * learner accepted. It is what makes a second accept refusable with the first acceptance's date
 * instead of doubling the week. The blocks themselves live in `planned_blocks` with
 * `source = 'exam-prep'`; this row records only the decision. One row per exam (unique index).
 */
export const examPlanAccepts = table(
  'exam_plan_accepts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    examId: integer('exam_id').notNull(),
    examTitle: text('exam_title').notNull(),
    acceptedAt: text('accepted_at').notNull(),
    blockCount: integer('block_count').notNull(),
    totalMinutes: integer('total_minutes').notNull(),
    plannedReviews: integer('planned_reviews').notNull(),
  },
  (t) => [uniqueIndex('exam_plan_accepts_exam_uq').on(t.examId)],
)
export type ExamPlanAcceptRow = typeof examPlanAccepts.$inferSelect

/**
 * Saved exam plans (migration 352, spec 19.24 PLN-325): the plan a learner comes back to, with the
 * date it was computed and the assumptions it used. One row per exam, replaced on recompute, so a
 * saved plan is never duplicated. Acceptance lives in `exam_plan_accepts`; the blocks live in
 * `planned_blocks` with `source = 'exam-prep'`.
 */
export const savedExamPlans = table(
  'saved_exam_plans',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    examId: integer('exam_id').notNull(),
    /** When the plan was computed; the date every stale mark is stated against. */
    computedAt: text('computed_at').notNull(),
    /** The plan options and its figures, as JSON: what the saved plan was computed from. */
    assumptionsJson: text('assumptions_json').notNull(),
    /** Set when this saved plan's blocks were accepted (PLN-321). */
    acceptedAt: text('accepted_at'),
  },
  (t) => [uniqueIndex('saved_exam_plans_exam_uq').on(t.examId)],
)
export type SavedExamPlanRow = typeof savedExamPlans.$inferSelect

/**
 * Voice tutor practice sessions (migration 333, spec 46.05 MTC-504). Deliberately NOT a review: no grade,
 * no revlog reference and no FSRS columns, so nothing here can move a card's memory state. `cardId` is
 * nullable and has no foreign key: the tutor runs on a typed topic too, and deleting a card must not delete
 * the record of having practised it. Not lane L9's `tutor_sessions` (migration 143), which is a booking.
 */
export const tutorPracticeSessions = table(
  'tutor_practice_sessions',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id').notNull(),
    cardId: integer('card_id'),
    topicKey: text('topic_key').notNull(),
    topic: text('topic').notNull(),
    finalRung: integer('final_rung').notNull(),
    revealedAnswer: integer('revealed_answer', { mode: 'boolean' }).notNull().default(false),
    attemptCount: integer('attempt_count').notNull().default(0),
    turnCount: integer('turn_count').notNull().default(0),
    startedAt: text('started_at').notNull(),
    lastTurnAt: text('last_turn_at').notNull(),
    completedAt: text('completed_at'),
  },
  (t) => [
    index('tutor_practice_sessions_owner_card_idx').on(t.ownerId, t.cardId, t.lastTurnAt),
    index('tutor_practice_sessions_owner_topic_idx').on(t.ownerId, t.topicKey, t.lastTurnAt),
  ],
)

export type TutorPracticeSessionRow = typeof tutorPracticeSessions.$inferSelect

// ==== lane A17 / spec 24 corpus additions (append-only region) ==================
// Kept at the tail on purpose: additive only, so a forward merge of main never
// conflicts with another lane's schema work.
/**
 * An authored exam question (spec 24/09 ARE-128, 24/20 ARE-211). It belongs to
 * one profile and lives independently of any card deck, so an exam can be sat
 * without cards behind it. `stableId` is the question's identity for its whole
 * life, which is what statistics aggregate over; `revision` is the newest row
 * in `exam_question_revisions`, so a past attempt can always read the wording
 * and the key it was actually sat under.
 */
export const examQuestions = table(
  'exam_questions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    profileId: integer('profile_id')
      .notNull()
      .references(() => examProfiles.id, { onDelete: 'cascade' }),
    /** Stable across every revision and never reused (ARE-211 rule 4). */
    stableId: text('stable_id').notNull(),
    type: text('type').$type<ExamQuestionType>().notNull(),
    level: text('level').$type<ExamQuestionLevel>().notNull(),
    prompt: text('prompt').notNull(),
    promptDirection: text('prompt_direction').$type<ExamTextDirection>().notNull().default('auto'),
    payload: text('payload', { mode: 'json' }).$type<ExamQuestionPayload>().notNull(),
    /** The passage this question reads from, by stable id (ARE-129). */
    passageStableId: text('passage_stable_id'),
    /** Where it came from (ARE-186); `unknown` on rows written before this. */
    provenanceSource: text('provenance_source')
      .$type<ExamQuestionSource>()
      .notNull()
      .default('unknown'),
    provenanceRef: text('provenance_ref'),
    licenseNote: text('license_note').notNull().default(''),
    /** Shown only after grading (ARE-128 rule 1). */
    explanation: text('explanation').notNull().default(''),
    /** Newest revision; matches the last row written for this question. */
    revision: integer('revision').notNull().default(1),
    /** Retired questions keep their history and are left out of new versions. */
    retiredAt: text('retired_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('exam_questions_profile_stable_uq').on(t.profileId, t.stableId),
    index('exam_questions_profile_idx').on(t.profileId),
  ],
)
export type ExamQuestionRow = typeof examQuestions.$inferSelect

/**
 * Append-only revision history of one authored question (ARE-211). Editing
 * writes the next revision and never rewrites an older one, and `keyChange`
 * marks the revisions that changed the answer key rather than the wording, so
 * statistics never silently mix two different questions.
 */
export const examQuestionRevisions = table(
  'exam_question_revisions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    questionId: integer('question_id')
      .notNull()
      .references(() => examQuestions.id, { onDelete: 'cascade' }),
    revision: integer('revision').notNull(),
    prompt: text('prompt').notNull(),
    promptDirection: text('prompt_direction').$type<ExamTextDirection>().notNull().default('auto'),
    payload: text('payload', { mode: 'json' }).$type<ExamQuestionPayload>().notNull(),
    explanation: text('explanation').notNull().default(''),
    /** FNV-1a of the canonical answer key, so a key change is detectable. */
    keyHash: text('key_hash').notNull(),
    keyChange: integer('key_change', { mode: 'boolean' }).notNull().default(false),
    /** One line from the author; empty is allowed (ARE-210 rule 2). */
    changelog: text('changelog').notNull().default(''),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('exam_question_revisions_q_rev_uq').on(t.questionId, t.revision)],
)
export type ExamQuestionRevisionRow = typeof examQuestionRevisions.$inferSelect
/**
 * An authored exam passage (spec 24/09 ARE-129): the text a set of questions
 * reads from, with its declared language and direction and its glossary
 * footnotes. A passage a running exam reads from is locked for edits until the
 * attempt closes (rule 4), so publishing freezes the passages into the version
 * beside the questions that point at them.
 */
export const examPassages = table(
  'exam_passages',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    profileId: integer('profile_id')
      .notNull()
      .references(() => examProfiles.id, { onDelete: 'cascade' }),
    /** Stable across every edit and never reused, like a question's (ARE-211). */
    stableId: text('stable_id').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    language: text('language').$type<ExamPassageLanguage>().notNull(),
    /** Declared, not derived: `auto` follows the language (LAN-003). */
    direction: text('direction').$type<ExamTextDirection>().notNull().default('auto'),
    /** Glossary footnotes, each anchored to a span of the body (rule 2). */
    footnotes: text('footnotes', { mode: 'json' })
      .$type<readonly ExamPassageFootnote[]>()
      .notNull()
      .default([]),
    /** Words in the body, counted with Arabic marks stripped (rule 3). */
    wordCount: integer('word_count').notNull().default(0),
    /** Reading speed for the estimate; null falls back to the profile's. */
    wordsPerMinute: integer('words_per_minute'),
    retiredAt: text('retired_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('exam_passages_profile_stable_uq').on(t.profileId, t.stableId),
    index('exam_passages_profile_idx').on(t.profileId),
  ],
)
export type ExamPassageRow = typeof examPassages.$inferSelect

/**
 * A reusable exam blueprint (spec 24/22 ARE-222): the structure of an exam
 * without its questions, stored as the same config the simulator assembles
 * from so applying one can never produce a format the assembly does not
 * understand. `provenance` records where it was saved from (ARE-186) and
 * `authorCredit` is the line shown when it is shared (ARE-195).
 */
export const examBlueprints = table(
  'exam_blueprints',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    nameEn: text('name_en').notNull(),
    nameAr: text('name_ar').notNull(),
    /** Sections, timing and scoring exactly as the profile config holds them. */
    config: text('config', { mode: 'json' }).$type<ExamProfileConfig>().notNull(),
    provenance: text('provenance', { mode: 'json' }).$type<ExamBlueprintProvenance | null>(),
    authorCredit: text('author_credit').notNull().default(''),
    /** The workspace the template belongs to (migration 623); `local` for rows from before it. */
    workspaceId: text('workspace_id').notNull().default('local'),
    retiredAt: text('retired_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('exam_blueprints_name_idx').on(t.nameEn),
    index('exam_blueprints_workspace_idx').on(t.workspaceId, t.retiredAt),
  ],
)
export type ExamBlueprintRow = typeof examBlueprints.$inferSelect

// ==== end lane A17 / spec 24 corpus additions ==================================

/**
 * Platform intake diagnostics log (migration 409, spec 25). One row per link, share or import event set
 * aside. Reason codes and counts only, never content. Device-local: on the sync skip list.
 */
export const platformIntakeLog = table(
  'platform_intake_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    at: text('at').notNull(),
    kind: text('kind').notNull(),
    outcome: text('outcome').notNull(),
    reason: text('reason').notNull(),
    platform: text('platform').notNull().default('web'),
    count: integer('count').notNull().default(1),
  },
  (t) => [index('platform_intake_log_at_idx').on(t.at)],
)
export type PlatformIntakeLogRow = typeof platformIntakeLog.$inferSelect

/**
 * Import batch manifests (migration 410, spec 25). The manifest JSON is owned by
 * `@learning-hub/core/platform-intake`. Device-local: on the sync skip list.
 */
export const importManifests = table('import_manifests', {
  batchId: text('batch_id').primaryKey(),
  manifest: text('manifest').notNull(),
  startedAt: text('started_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  finishedAt: text('finished_at'),
})
export type ImportManifestRow = typeof importManifests.$inferSelect

/**
 * Public sites (migration 397, spec 14.4 SIT-001). One row per published page tree: the root
 * page, the access mode, the head settings and the public address. `public_id` is null while the
 * site is a draft or after it is unpublished, so an address that is gone stops resolving instead
 * of answering a stale copy (SIT-005 rule 1).
 */
export const sites = table(
  'sites',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    rootPageId: text('root_page_id').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    /** view, play or edit (SIT-002). One mode for the whole site. */
    mode: text('mode').$type<'view' | 'play' | 'edit'>().notNull().default('view'),
    /** Search engines are told no by default (SIT-006 rule 1). */
    indexable: integer('indexable', { mode: 'boolean' }).notNull().default(false),
    /** Review markers on the pages, which is what makes a site a wiki (SIT-008). */
    wiki: integer('wiki', { mode: 'boolean' }).notNull().default(false),
    theme: text('theme', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    /** Third-party origins the owner opted into, as JSON string[] (SIT-004 rule 5, migration 398). */
    embedDomains: text('embed_domains', { mode: 'json' }).$type<string[] | null>(),
    /** MSL-001 (spec 14.121): the languages this site publishes in, primary
     * first. Empty means the owner never declared any, and the site reads as
     * its single theme language. */
    languages: text('languages', { mode: 'json' }).$type<string[]>().notNull().default([]),
    /** The language served when a page exists in no other one: the honest
     * fallback, never a redirect. */
    primaryLanguage: text('primary_language').notNull().default(''),
    publicId: text('public_id'),
    publishedAt: integer('published_at'),
    unpublishedAt: integer('unpublished_at'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (t) => [
    // A public id is unique while it exists; SQLite allows many NULLs, so drafts coexist.
    uniqueIndex('sites_public_id_uq').on(t.publicId),
    index('sites_workspace_idx').on(t.workspaceId, t.deletedAt),
  ],
)
export type SiteRow = typeof sites.$inferSelect

/**
 * The include list (SIT-001): one row per published page, in tree order. `position` is the order
 * the page holds inside the site, so navigation never depends on the order pages were ticked.
 * Review columns carry the wiki marker (SIT-008).
 */
export const sitePages = table(
  'site_pages',
  {
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    pageId: text('page_id').notNull(),
    position: integer('position').notNull(),
    includeChildren: integer('include_children', { mode: 'boolean' }).notNull().default(false),
    reviewState: text('review_state')
      .$type<'unverified' | 'verified' | 'needs_review'>()
      .notNull()
      .default('unverified'),
    verifiedAt: integer('verified_at'),
    verifiedBy: text('verified_by'),
    reviewIntervalDays: integer('review_interval_days').notNull().default(180),
    /** MSL-001 (spec 14.121): the page's one language. Empty until the owner
     * declares the site's languages; a bilingual page is two pages linked as
     * counterparts, never one half-and-half page. */
    language: text('language').notNull().default(''),
    /** The page in another language that answers the same question. */
    counterpartPageId: text('counterpart_page_id'),
    /** MSL-002: a photo page or a map needs no translation, so it leaves the
     * owner's gap list instead of nagging there forever. */
    noTranslationNeeded: integer('no_translation_needed', { mode: 'boolean' })
      .notNull()
      .default(false),
  },
  (t) => [primaryKey({ columns: [t.siteId, t.pageId] })],
)
export type SitePageRow = typeof sitePages.$inferSelect

/** Named accounts that may edit a site (SIT-002 rule 6: a link is never edit access). */
export const siteEditors = table(
  'site_editors',
  {
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    principalId: text('principal_id').notNull(),
    addedAt: integer('added_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.siteId, t.principalId] })],
)
export type SiteEditorRow = typeof siteEditors.$inferSelect

/**
 * Manual collections (spec 05.39 KNW-520/521/522, migration 198): a named,
 * ordered, hand-picked list of notes, separate from saved queries and tags.
 * `nameKey` is the case-folded name the uniqueness check uses, so "Reading"
 * and "reading" are the same list (rule 1) while `name` keeps the user's
 * characters. `position` is a fractional key, so a drag reorder writes one row
 * and syncs as-is. Deleting a collection never touches a note (rule 6).
 * All three tables sync: text ids, tombstones, `updatedAt` last-write-wins,
 * partial unique natural keys over live rows — see migration 198.
 */
export const collections = table(
  'collections',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    ownerId: text('owner_id').notNull(),
    name: text('name').notNull(),
    /** Case-folded name: the uniqueness key, never shown. */
    nameKey: text('name_key').notNull(),
    icon: text('icon'),
    /** Up to 300 characters (rule 7). */
    description: text('description'),
    position: text('position').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [uniqueIndex('collections_natural_uq').on(t.workspaceId, t.ownerId, t.nameKey)],
)
export type CollectionRow = typeof collections.$inferSelect

/**
 * One note's place in one collection (migration 198). `noteId` is a page id,
 * never a path, so a rename or move does not break the list. A note appears at
 * most once per list (rule 5) and in as many lists as it likes (rule 4).
 */
export const collectionItems = table(
  'collection_items',
  {
    id: text('id').primaryKey(),
    collectionId: text('collection_id').notNull(),
    noteId: text('note_id').notNull(),
    position: text('position').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('collection_items_natural_uq').on(t.collectionId, t.noteId),
    index('collection_items_note_idx').on(t.noteId),
  ],
)
export type CollectionItemRow = typeof collectionItems.$inferSelect

/**
 * A role on a collection LIST (migration 198, KNW-522): `view` or `edit` the
 * list only. Neither grants access to the notes in it (rule 1), so a viewer
 * sees the items they can already read and a count of the rest.
 */
export const collectionShares = table(
  'collection_shares',
  {
    id: text('id').primaryKey(),
    collectionId: text('collection_id').notNull(),
    /** user | link */
    principalKind: text('principal_kind').notNull(),
    principalId: text('principal_id').notNull(),
    /** view | edit — a list role, never note access. */
    role: text('role').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('collection_shares_natural_uq').on(t.collectionId, t.principalKind, t.principalId),
    index('collection_shares_collection_idx').on(t.collectionId),
  ],
)
export type CollectionShareRow = typeof collectionShares.$inferSelect

/**
 * The owner-ordered public menu (NAV-001): per site and per language, so an Arabic menu orders
 * itself independently. An item points at a page, an external URL or a group and nothing else;
 * depth is capped at two in core, and `position` is stored rather than inferred.
 */
export const siteNavItems = table(
  'site_nav_items',
  {
    id: text('id').primaryKey(),
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    parentId: text('parent_id'),
    kind: text('kind').$type<'page' | 'external' | 'group'>().notNull(),
    /** Page id, URL, or null for a group. */
    target: text('target'),
    label: text('label').notNull(),
    position: integer('position').notNull(),
    language: text('language').notNull().default('en'),
  },
  (t) => [index('site_nav_items_site_idx').on(t.siteId, t.language, t.position)],
)
export type SiteNavItemRow = typeof siteNavItems.$inferSelect

/** One row per old path (NAV-003): a second rename retargets the row, so a chain stays one hop. */
export const siteRedirects = table(
  'site_redirects',
  {
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    fromPath: text('from_path').notNull(),
    toPath: text('to_path').notNull(),
    createdAt: integer('created_at').notNull(),
    reason: text('reason').notNull().default('rename'),
  },
  (t) => [primaryKey({ columns: [t.siteId, t.fromPath] })],
)
export type SiteRedirectRow = typeof siteRedirects.$inferSelect

/** The published-page search index (NAV-002), rebuilt at publish from published pages only. */
export const siteSearchDocs = table(
  'site_search_docs',
  {
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    /** Null when the page is open; a rule id when the page is behind one. */
    accessRule: text('access_rule'),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.siteId, t.slug] })],
)
export type SiteSearchDocRow = typeof siteSearchDocs.$inferSelect

/** The owner-written text a missing path shows (NAV-004), one row per site. */
export const siteNotFoundPages = table('site_not_found_pages', {
  siteId: text('site_id')
    .primaryKey()
    .references(() => sites.id),
  body: text('body').notNull(),
  updatedAt: integer('updated_at').notNull(),
})
export type SiteNotFoundPageRow = typeof siteNotFoundPages.$inferSelect

/**
 * Subscribable calendar feed addresses (spec 10.54, token signed). Only the address's sha256 is
 * stored: the address is shown once when it is made, and rotating replaces it. A revoked row stays
 * so the owner's list keeps its history. Device-local, like the other per-install settings.
 */
export const calendarFeedTokens = table(
  'calendar_feed_tokens',
  {
    id: text('id').primaryKey(),
    tokenHash: text('token_hash').notNull(),
    label: text('label').notNull(),
    /** Which parts of the calendar the address may read: exams, plan, due. */
    scopes: text('scopes', { mode: 'json' }).$type<string[]>().notNull().default(['exams']),
    createdAt: integer('created_at').notNull(),
    lastUsedAt: integer('last_used_at'),
    revokedAt: integer('revoked_at'),
    rotatedFromHash: text('rotated_from_hash'),
  },
  (t) => [uniqueIndex('calendar_feed_tokens_hash_uq').on(t.tokenHash)],
)
/**
 * Page presence (migration 391, spec 09 COL-002). One row per open tab. Epoch milliseconds. Short
 * lived and device-local: on the sync skip list.
 */
export const presenceSessions = table(
  'presence_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pageId: text('page_id').notNull(),
    userId: text('user_id').notNull(),
    deviceId: text('device_id').notNull(),
    tabId: text('tab_id').notNull(),
    state: text('state').notNull(),
    cursorJson: text('cursor_json'),
    lastSeenAt: integer('last_seen_at').notNull(),
    joinedAt: integer('joined_at').notNull(),
  },
  (t) => [
    uniqueIndex('presence_sessions_tab_uq').on(t.pageId, t.userId, t.deviceId, t.tabId),
    index('presence_sessions_page_seen_idx').on(t.pageId, t.lastSeenAt),
  ],
)
export type PresenceSessionRow = typeof presenceSessions.$inferSelect

/**
 * Collaboration op log (migration 392, spec 09 COL-001). Append-only; `id` is the page's sequence
 * number. On the sync skip list: ops travel through the collab transport.
 */
export const collabOps = table(
  'collab_ops',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pageId: text('page_id').notNull(),
    opKey: text('op_key').notNull(),
    replica: text('replica').notNull(),
    opJson: text('op_json').notNull(),
    /** The settled principal that wrote the op (migration 613); null on rows written before it. */
    actorId: text('actor_id'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('collab_ops_key_uq').on(t.pageId, t.opKey),
    index('collab_ops_page_idx').on(t.pageId, t.id),
  ],
)
export type CollabOpRow = typeof collabOps.$inferSelect

/**
 * One published database on a site (migration 398, spec 14.4 SIT-003): the view the owner named
 * (one per database, rule 1), the ticked column ids as JSON, and the row cap. The public read
 * applies the view's filter and sort before any column leaves the server, and an unticked column
 * is never sent (rule 3).
 */
export const siteDatabases = table(
  'site_databases',
  {
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    databaseId: text('database_id').notNull(),
    viewId: text('view_id').notNull(),
    columns: text('columns', { mode: 'json' }).$type<string[]>().notNull(),
    maxRows: integer('max_rows').notNull().default(5000),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.siteId, t.databaseId] })],
)
export type SiteDatabaseRow = typeof siteDatabases.$inferSelect

/**
 * One file a site serves from its own address (migration 399, spec 14.4 SIT-004). `path` carries
 * the content hash, so the cache header can allow a year (rule 1); `licence` is the line a font
 * must carry (rule 3); `source` records where the bytes came from (an upload or a workspace
 * image id), for the asset list in the settings.
 */
export const siteAssets = table(
  'site_assets',
  {
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    assetId: text('asset_id').notNull(),
    kind: text('kind').$type<'image' | 'font' | 'media'>().notNull(),
    path: text('path').notNull(),
    filename: text('filename').notNull(),
    mime: text('mime').notNull(),
    bytes: integer('bytes').notNull(),
    hash: text('hash').notNull(),
    licence: text('licence'),
    source: text('source'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.siteId, t.assetId] }),
    uniqueIndex('site_assets_path_uq').on(t.siteId, t.path),
  ],
)
export type SiteAssetRow = typeof siteAssets.$inferSelect

/** Asset bytes by content hash: an asset used by two sites is stored once (rule 9). */
export const siteAssetBlobs = table('site_asset_blobs', {
  hash: text('hash').primaryKey(),
  mime: text('mime').notNull(),
  bytes: integer('bytes').notNull(),
  dataBase64: text('data_base64').notNull(),
  createdAt: integer('created_at').notNull(),
})
export type SiteAssetBlobRow = typeof siteAssetBlobs.$inferSelect

/**
 * Collab seed marker (migration 393, spec 09 COL-001). One row per page whose blocks were turned into
 * the first ops of its log. On the sync skip list.
 */
export const collabSeeds = table('collab_seeds', {
  pageId: text('page_id').primaryKey(),
  seededAt: integer('seeded_at').notNull(),
  blockCount: integer('block_count').notNull(),
  opCount: integer('op_count').notNull(),
})
export type CollabSeedRow = typeof collabSeeds.$inferSelect

/** Live editing switch per page workspace (migration 394). No row means off. On the sync skip list. */
export const collabFlags = table('collab_flags', {
  workspaceId: text('workspace_id').primaryKey(),
  live: integer('live', { mode: 'boolean' }).notNull().default(false),
  updatedAt: integer('updated_at').notNull(),
})
export type CollabFlagRow = typeof collabFlags.$inferSelect

/**
 * An inbound webhook endpoint (migration 400, spec 14.6 WHK-007): the workspace's receiver for
 * another service's call. The path token is stored only as its SHA-256 hash; the signature
 * secret is sealed like an outbound secret and no read path returns it.
 */
export const inboundEndpoints = table(
  'inbound_endpoints',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    label: text('label').notNull(),
    scheme: text('scheme').notNull().default('path'),
    pathTokenHash: text('path_token_hash').notNull(),
    secretEnc: text('secret_enc'),
    enabled: integer('enabled', { mode: 'boolean' }).notNull(),
    lastCalledAt: integer('last_called_at'),
    lastStatus: text('last_status'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('inbound_endpoints_token_idx').on(t.pathTokenHash),
    index('inbound_endpoints_workspace_idx').on(t.workspaceId),
  ],
)
export type InboundEndpointRow = typeof inboundEndpoints.$inferSelect

/**
 * One accepted inbound call per (endpoint, idempotency key) (migration 400, WHK-007 rule 6):
 * the idempotency ledger. The row records the event the call produced, so a retry answers with
 * the first call's result and emits nothing twice.
 */
export const inboundCalls = table(
  'inbound_calls',
  {
    endpointId: text('endpoint_id').notNull(),
    idemKey: text('idem_key').notNull(),
    eventId: text('event_id').notNull(),
    calledAt: integer('called_at').notNull(),
    status: text('status').notNull(),
  },
  (t) => [primaryKey({ columns: [t.endpointId, t.idemKey] })],
)
export type InboundCallRow = typeof inboundCalls.$inferSelect

/**
 * A pinned relation between two pages (spec 04.36 PGS-473, migration 203). One row per pair:
 * symmetric unless `oneWay`, in which case it reads from `pageId` to `otherId` only. Device-local
 * and workspace-scoped; no page text lives here.
 */
export const pageRelations = table(
  'page_relations',
  {
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    otherId: text('other_id').notNull(),
    oneWay: integer('one_way', { mode: 'boolean' }).notNull().default(false),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.pageId, t.otherId] }),
    index('page_relations_other_idx').on(t.otherId),
  ],
)
export type PageRelationRow = typeof pageRelations.$inferSelect

/**
 * Stored edges of kind `relation` (KNW-531, migration 690): one row per target of a relation, kept
 * in step by diffing each edit. A two-way relation's reverse edge is virtual and has no row.
 */
export const pageRelationEdges = table(
  'page_relation_edges',
  {
    workspaceId: text('workspace_id').notNull(),
    sourceId: text('source_id').notNull(),
    targetId: text('target_id').notNull(),
    kind: text('kind').notNull().default('relation'),
    propertyName: text('property_name').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sourceId, t.targetId, t.kind, t.propertyName] }),
    index('page_relation_edges_target_idx').on(t.workspaceId, t.targetId),
  ],
)

/** A related-panel row one person hid (spec 04.36 PGS-471 rule 5, migration 203). */
export const relatedHidden = table(
  'related_hidden',
  {
    workspaceId: text('workspace_id').notNull(),
    userId: text('user_id').notNull(),
    pageId: text('page_id').notNull(),
    otherId: text('other_id').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.pageId, t.otherId] })],
)
export type RelatedHiddenRow = typeof relatedHidden.$inferSelect
/**


/**
 * One time secrets (migration 325, specs 27.55 and 27.99, ENC-540 to ENC-549). One row per secret:
 * its read limit and count, its expiry, and when it was revoked, used or last read. `ciphertext` is
 * opaque to the service because the item key lives in the link fragment, and `owner_id` is the verified
 * principal's actor id, set by the route and never read from a request body.
 */
export const oneTimeSecrets = table('one_time_secrets', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull(),
  title: text('title'),
  readLimit: text('read_limit').notNull(),
  readCount: integer('read_count').notNull().default(0),
  ciphertext: text('ciphertext').notNull(),
  expiresAt: integer('expires_at').notNull(),
  createdAt: integer('created_at').notNull(),
  revokedAt: integer('revoked_at'),
  usedAt: integer('used_at'),
  lastReadAt: integer('last_read_at'),
})

export type OneTimeSecretRow = typeof oneTimeSecrets.$inferSelect

/**
 * Exam plan versions (migration 354, spec 19/03 PLN-125): every regenerated plan, with the inputs it
 * was made from and the plan itself, so the previous version stays readable for comparison. The
 * newest three are kept per exam; older ones are pruned with a note. A version whose exam row is
 * gone is orphaned and is never offered for regeneration.
 */
export const prepPlanVersions = table(
  'prep_plan_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    examId: integer('exam_id').notNull(),
    /** When this version was computed. */
    createdAt: text('created_at').notNull(),
    /** What produced it: 'exam-prep' for the review planner. */
    mode: text('mode').notNull(),
    /** Hash of the inputs, so two regenerations from the same state are recognisable. */
    inputsHash: text('inputs_hash').notNull(),
    /** The inputs themselves, as JSON: seen cards, mean recall, days left, per-day limit. */
    inputsJson: text('inputs_json').notNull(),
    /** The plan, as JSON. */
    planJson: text('plan_json').notNull(),
  },
  (t) => [index('prep_plan_versions_exam_idx').on(t.examId, t.createdAt)],
)
export type PrepPlanVersionRow = typeof prepPlanVersions.$inferSelect

/** A workspace's page status values (spec 04.35 PGS-460, migration 204). Keys are fixed; label and color are the workspace's. */
export const workspaceStatuses = table(
  'workspace_statuses',
  {
    workspaceId: text('workspace_id').notNull(),
    key: text('key').notNull(),
    label: text('label').notNull(),
    color: text('color').notNull(),
    position: integer('position').notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.key] })],
)
export type WorkspaceStatusRow = typeof workspaceStatuses.$inferSelect

/** A page's status when it is not none (PGS-460 rule 5). */
export const pageStatus = table(
  'page_status',
  {
    pageId: text('page_id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    statusKey: text('status_key').notNull(),
    changedBy: text('changed_by').notNull(),
    changedAt: integer('changed_at').notNull(),
  },
  (t) => [index('page_status_ws_idx').on(t.workspaceId, t.statusKey)],
)
export type PageStatusRow = typeof pageStatus.$inferSelect

/** A review request on a page (PGS-461, migration 204). */
export const pageApprovalRequests = table(
  'page_approval_requests',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    requestedBy: text('requested_by').notNull(),
    /** A calendar day, `YYYY-MM-DD`, in the workspace's day (PGS-462 rule 1). */
    dueDate: text('due_date'),
    note: text('note'),
    state: text('state').$type<'open' | 'approved' | 'changes' | 'canceled'>().notNull(),
    /** The page's edit time at the request, so a later edit flags the earlier approvals. */
    pageUpdatedAt: integer('page_updated_at').notNull(),
    requestedAt: integer('requested_at').notNull(),
    closedAt: integer('closed_at'),
    overdueNotifiedAt: integer('overdue_notified_at'),
  },
  (t) => [index('page_approval_requests_page_idx').on(t.pageId, t.state)],
)
export type PageApprovalRequestRow = typeof pageApprovalRequests.$inferSelect

/** One named reviewer of a review and their vote (PGS-461). */
export const reviewVotes = table(
  'review_votes',
  {
    reviewId: text('review_id').notNull(),
    userId: text('user_id').notNull(),
    vote: text('vote').$type<'pending' | 'approve' | 'changes'>().notNull(),
    comment: text('comment'),
    votedAt: integer('voted_at'),
    snoozedUntil: integer('snoozed_until'),
  },
  (t) => [
    primaryKey({ columns: [t.reviewId, t.userId] }),
    index('review_votes_user_idx').on(t.userId),
  ],
)
export type ReviewVoteRowDb = typeof reviewVotes.$inferSelect

/** The review interval, last review and verification of a page (PGS-463, PGS-464). */
export const pageFreshness = table('page_freshness', {
  pageId: text('page_id').primaryKey(),
  workspaceId: text('workspace_id').notNull(),
  intervalDays: integer('interval_days'),
  lastReviewedAt: integer('last_reviewed_at'),
  lastReviewedBy: text('last_reviewed_by'),
  verifiedBy: text('verified_by'),
  verifiedAt: integer('verified_at'),
  verifiedUntil: integer('verified_until'),
})
export type PageFreshnessRow = typeof pageFreshness.$inferSelect
/**
 * Auto tag patterns (migration 327, RLS-003). One pattern per row, keyed by `patternKey` (the sync
 * natural key `pat:<patternKey>`). `matchesJson` is a JSON array of strings or numbers. Deletes are
 * tombstones (`deletedAt`) so sync carries them; the partial unique index frees the key.
 */
export const captureAutoTagPatterns = table(
  'capture_auto_tag_patterns',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    patternKey: text('pattern_key').notNull(),
    tag: text('tag').notNull(),
    matchesJson: text('matches_json').notNull(),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('capture_auto_tag_patterns_key_uq')
      .on(t.patternKey)
      .where(sql`"deleted_at" IS NULL`),
  ],
)
export type CaptureAutoTagPatternRow = typeof captureAutoTagPatterns.$inferSelect

/**
 * The course change log (spec 21 LMS-167): one append-only row per authoring change, naming the
 * course, the version it belongs to, who changed it, what they did and what it touched. A
 * correction is a new row, and the log deletes with its course.
 */
export const authoringLog = table(
  'authoring_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    version: text('version'),
    actorId: text('actor_id').notNull(),
    action: text('action').notNull(),
    targetKind: text('target_kind'),
    targetId: text('target_id'),
    at: text('at').notNull(),
  },
  (t) => [index('authoring_log_course_idx').on(t.courseId, t.at)],
)

/**
 * Weakness snapshots (migration 334, spec 46.06 MTC-605). One row per owner per calendar day with the
 * counts the weakness page derives, so a trend can be read back. `owner_id` is the verified principal's
 * actor id, set by the route and never read from a request body; a second snapshot on the same day
 * replaces the first (`weakness_snapshots_owner_day_idx`).
 */
export const weaknessSnapshots = table(
  'weakness_snapshots',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id').notNull(),
    day: text('day').notNull(),
    takenAt: text('taken_at').notNull(),
    totalCards: integer('total_cards').notNull(),
    leechCount: integer('leech_count').notNull(),
    overconfidentCards: integer('overconfident_cards').notNull(),
    leechThreshold: integer('leech_threshold').notNull(),
  },
  (t) => [uniqueIndex('weakness_snapshots_owner_day_idx').on(t.ownerId, t.day)],
)
export type WeaknessSnapshotRow = typeof weaknessSnapshots.$inferSelect

/**
 * Per-device settings the planner day surfaces keep for the owner (spec 08.05, AMB-501/504/506).
 *
 * Three small documents - the fitted energy curve, the night guard preferences and the exam windows -
 * stored one row per key rather than a column each, because they are read whole, written whole, and
 * their shape belongs to core, not to SQL. The key is validated at the route, and the value is the
 * exact JSON the client already wrote to localStorage, so the move off the device is a read and a
 * write in the same shape.
 */
export const plannerDayStore = table('planner_day_store', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull(),
})

/**
 * Self-regulated learning sessions (migration 271, spec 46.01 MTC-107). One row per sitting of the SRL
 * studio: the forethought plan as the learner set it, then, on completion, the maturity index computed
 * from the three phase scores (0..1, the engine's own scale). `owner_id` is the verified principal's
 * actor id, set by the route and never read from a request body. Sessions are the learner's own record,
 * so the history is `(owner_id, started_at)` and the row is never deleted by the studio.
 */
export const srlSessions = table(
  'srl_sessions',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id').notNull(),
    challengeId: text('challenge_id').notNull(),
    goalOrientation: text('goal_orientation').notNull(),
    goalStatement: text('goal_statement').notNull(),
    copesJson: text('copes_json').notNull(),
    checkpointIdsJson: text('checkpoint_ids_json').notNull(),
    attributionId: text('attribution_id'),
    selfEvaluation: real('self_evaluation').notNull().default(0.5),
    adaptivePlan: text('adaptive_plan').notNull().default(''),
    status: text('status').$type<'active' | 'completed'>().notNull().default('active'),
    startedAt: text('started_at').notNull(),
    completedAt: text('completed_at'),
    metricsJson: text('metrics_json'),
  },
  (t) => [index('srl_sessions_owner_started_idx').on(t.ownerId, t.startedAt)],
)
export type SrlSessionRow = typeof srlSessions.$inferSelect
// ==== lane L26 / spec 26 discovery additions (append-only region) ===============
// Kept at the tail on purpose: additive only, no edits above this line, so a
// forward merge of main never conflicts with other lanes' schema work.
/**
 * Discovered peers (migration 421, spec 26 DISC-001/DISC-005): one row per service instance seen
 * on the local network. A row is a candidate and nothing more: it never proves identity and never
 * authorizes a session (DISC-073 rule 3). Device-local: what this device can see on its own
 * network says nothing about another device's network, so the table is on the sync skip list.
 */
export const discoveredPeers = table(
  'discovered_peers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The service instance label, as advertised. Renames create a new instance name. */
    instanceName: text('instance_name').notNull(),
    /** The DNS-SD service type, e.g. `_learninghub-sync._tcp` (DISC-008). */
    serviceType: text('service_type').notNull(),
    /** The transport that saw the peer, e.g. `lan`. */
    transport: text('transport').notNull(),
    /** Resolved host name, absent until an SRV record arrives. */
    host: text('host'),
    /** Resolved port, absent until an SRV record arrives. */
    port: integer('port'),
    /** The TXT record as a JSON object of key/value strings; no content ever goes here. */
    txt: text('txt').notNull().default('{}'),
    /** First sighting, epoch ms. */
    firstSeen: integer('first_seen').notNull(),
    /** Last live response, epoch ms; a cache read never moves it (DISC-005 rule 5). */
    lastSeen: integer('last_seen').notNull(),
    /** found on a PTR, resolved on SRV and TXT, lost on expiry or goodbye (DISC-005). */
    state: text('state').$type<'found' | 'resolved' | 'lost'>().notNull().default('found'),
  },
  (t) => [
    uniqueIndex('discovered_peers_instance_uq').on(t.serviceType, t.instanceName),
    index('discovered_peers_last_seen_idx').on(t.lastSeen),
  ],
)
export type DiscoveredPeerRow = typeof discoveredPeers.$inferSelect

/**
 * This device's discovery identity (migration 422, spec 26 DISC-003/DISC-007/DISC-008): one row per
 * install, and its absence means the default name has never been stored. `device_id` is the opaque
 * stable id hash advertised as `did`, never a serial or MAC (DISC-008 rule 5); a rename changes the
 * display name and the conflict suffix and leaves `device_id` alone (DISC-003 rule 7).
 */
export const peerIdentity = table('peer_identity', {
  id: text('id').primaryKey().default('default'),
  /** Opaque stable device id hash (hex). Survives every rename; a reinstall rotates it. */
  deviceId: text('device_id').notNull(),
  /** The name advertised and shown on peers (DISC-007); validated in core before it is saved. */
  displayName: text('display_name').notNull(),
  /** 0 for the name as chosen, N for the Nth conflict suffix granted (DISC-003). */
  nameConflictSuffix: integer('name_conflict_suffix').notNull().default(0),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})
export type PeerIdentityRow = typeof peerIdentity.$inferSelect

/**
 * Local sync session records (migration 423, spec 26 LSYN-002 rule 2): one row per terminal
 * session, with the bytes each way, the last acknowledged chunk, the failure code and the merge
 * counts. Device-local: it is this device's own account of one exchange.
 */
export const syncConflicts = table(
  'sync_conflicts',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    peerId: text('peer_id').notNull(),
    subjectTable: text('subject_table').notNull(),
    subjectId: text('subject_id').notNull(),
    field: text('field').notNull(),
    winner: text('winner').$type<'incoming' | 'local'>().notNull(),
    localValue: text('local_value'),
    remoteValue: text('remote_value'),
    createdAt: integer('created_at').notNull(),
    resolvedAt: integer('resolved_at'),
    resolution: text('resolution').$type<'keep_local' | 'keep_remote' | 'kept_both'>(),
  },
  (t) => [index('sync_conflicts_unresolved_idx').on(t.resolvedAt, t.createdAt)],
)
export type SyncConflictRow = typeof syncConflicts.$inferSelect

export const syncSessions = table(
  'sync_sessions',
  {
    id: text('id').primaryKey(),
    peerId: text('peer_id').notNull(),
    transport: text('transport').notNull(),
    role: text('role').$type<'host' | 'guest'>().notNull(),
    state: text('state').$type<'done' | 'failed'>().notNull(),
    startedAt: integer('started_at').notNull(),
    endedAt: integer('ended_at').notNull(),
    bytesIn: integer('bytes_in').notNull().default(0),
    bytesOut: integer('bytes_out').notNull().default(0),
    lastAckedChunk: integer('last_acked_chunk'),
    lastErrorCode: text('last_error_code'),
    lastErrorMessage: text('last_error_message'),
    inserted: integer('inserted').notNull().default(0),
    updated: integer('updated').notNull().default(0),
    tombstoned: integer('tombstoned').notNull().default(0),
    cardsToReplay: integer('cards_to_replay').notNull().default(0),
  },
  (t) => [
    index('sync_sessions_peer_ended_idx').on(t.peerId, t.endedAt),
    index('sync_sessions_ended_idx').on(t.endedAt),
  ],
)
export type SyncSessionRow = typeof syncSessions.$inferSelect

/**
 * The local sync history-event stream (migration 424, spec 26 LSYN-030): an append-only log of
 * what changed, read with a cursor. It names the table, the row and the columns; the record stays
 * the only source of truth for the values.
 */
export const syncEvents = table(
  'sync_events',
  {
    seq: integer('seq').primaryKey({ autoIncrement: true }),
    id: text('id').notNull().unique(),
    kind: text('kind').notNull(),
    subjectTable: text('subject_table').notNull(),
    subjectId: text('subject_id').notNull(),
    /** JSON array of the column names that changed; empty when the event is "this row arrived". */
    changed: text('changed').notNull().default('[]'),
    peerId: text('peer_id'),
    hlc: integer('hlc').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [
    index('sync_events_at_idx').on(t.at),
    index('sync_events_subject_idx').on(t.subjectTable, t.subjectId),
  ],
)
export type SyncEventRow = typeof syncEvents.$inferSelect

/**
 * Where each event-stream listener has read up to (migration 425, spec 26 LSYN-030): one row per
 * listener name, so a listener that misses events can report the cursor it lost rather than
 * silently starting again from the beginning.
 */
export const syncListenerCursors = table('sync_listener_cursors', {
  listener: text('listener').primaryKey(),
  cursor: text('cursor').notNull(),
  updatedAt: integer('updated_at').notNull(),
})
export type SyncListenerCursorRow = typeof syncListenerCursors.$inferSelect
// ==== end lane L26 / spec 26 discovery additions ===============================

/**
 * Feature flags and the surfaces they gate (spec FFL-001 / FFL-002, unit T6). The rows are the
 * store `@learning-hub/core/flags/evaluate` reads a snapshot from; migration 535 creates the table
 * on an existing database.
 */
export const featureFlags = table('feature_flags', {
  name: text('name').primaryKey(),
  gates: text('gates').notNull().default(''),
  ownerId: text('owner_id').notNull(),
  createdAt: text('created_at').notNull(),
  surfaces: text('surfaces').notNull().default(''),
  rolloutPercent: integer('rollout_percent').notNull().default(0),
})

/**
 * Reading order per page (migration 412, spec 18/07 RAX-003). One row per change: the current order is the
 * highest `version`, and `kind` records whether the row is a correction or the undo of one. `blockIds` is the
 * JSON array of block ids in reading order, empty when the page is back to its detected order, so the
 * extracted text is never stored twice. Append-only, so it syncs without tombstones and a second device sees
 * the same history.
 */
export const pdfReadingOrder = table(
  'pdf_reading_order',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    documentId: text('document_id').notNull(),
    page: integer('page').notNull(),
    version: integer('version').notNull(),
    blockIds: text('block_ids').notNull(),
    kind: text('kind').notNull().default('correct'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('pdf_reading_order_version_uq').on(t.documentId, t.page, t.version)],
)
export type PdfReadingOrderRow = typeof pdfReadingOrder.$inferSelect

/**
 * One stored result version of an attempt (ARE-053). Grading writes version 1;
 * every later correction is a new version beside it, so a learner who saw a
 * score keeps seeing it as history with the reason it changed.
 */
export const examResultVersions = table(
  'exam_result_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    /** initial, answer_key_corrected or teacher_override. */
    reason: text('reason').notNull(),
    score: text('score', { mode: 'json' }).notNull(),
    /** Per-question outcomes frozen with this version. */
    questions: text('questions', { mode: 'json' }).notNull(),
    /** The line the learner reads when a score changed. */
    note: text('note').notNull().default(''),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('exam_result_versions_attempt_version_uq').on(t.attemptId, t.version)],
)
export type ExamResultVersionRow = typeof examResultVersions.$inferSelect

/**
 * A teacher's judgement on one question of an attempt (ARE-054). The reason is
 * required, and the row belongs to the result version it produced, so the
 * learner can always read why a mark differs from the machine grade.
 */
export const examScoreOverrides = table(
  'exam_score_overrides',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    resultVersion: integer('result_version').notNull(),
    /** The question's stable id, so an override survives a re-edit. */
    stableId: text('stable_id').notNull(),
    /** correct, wrong, or a fraction of the question's credit from 0 to 1. */
    credit: text('credit').notNull(),
    reason: text('reason').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('exam_score_overrides_attempt_idx').on(t.attemptId)],
)
export type ExamScoreOverrideRow = typeof examScoreOverrides.$inferSelect

/**
 * Append-only log of everything grading-relevant that happened to an attempt
 * (ARE-058): start, saves, submit, expiry, grading runs, regrades, overrides.
 * Server timestamps only, and the rows go with the attempt when it is deleted.
 */
export const examAttemptLog = table(
  'exam_attempt_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    /** started, saved, submitted, expired, grading_started, graded, failed, regraded, overridden. */
    event: text('event').notNull(),
    /** Free-form detail: the answer count saved, the version written, the reason. */
    detail: text('detail').notNull().default(''),
    at: text('at').notNull(),
  },
  (t) => [index('exam_attempt_log_attempt_idx').on(t.attemptId)],
)
export type ExamAttemptLogRow = typeof examAttemptLog.$inferSelect

/**
 * One integrity event of a sitting (spec 24/18 ARE-196, ARE-201, 24/41 ARE-347).
 *
 * What is stored is a kind, a server instant and - for a leave - how long focus
 * was away. There is no content column and there will not be one: no keystroke,
 * no screenshot, no window title, no other app's name. A kind outside the
 * module's `RECORDED_KINDS` is refused before it reaches this table, so a row
 * here is always one of the three the spec allows.
 *
 * `consent` is the learner's answer to the disclosure and is kept even when it
 * is a decline: a decline is the record that nothing was collected, and without
 * it "records nothing" would be indistinguishable from "the client never asked".
 * `granted` is null on every other kind.
 */
export const examIntegrityEvents = table(
  'exam_integrity_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    /** The sitting's workspace, so a teacher's read is scoped without a join. */
    workspaceId: text('workspace_id').notNull().default('local'),
    /** consent, statement or leave. */
    kind: text('kind').notNull(),
    /** Server instant: the client's clock never writes this column. */
    at: text('at').notNull(),
    /** A leave's length in milliseconds; null on every other kind. */
    durationMs: integer('duration_ms'),
    /** On a consent row, whether the learner granted it. */
    granted: integer('granted', { mode: 'boolean' }),
    /** The disclosure version the learner answered (ARE-540 rule 5). */
    disclosureVersion: text('disclosure_version'),
  },
  (t) => [
    index('exam_integrity_events_attempt_idx').on(t.attemptId),
    index('exam_integrity_events_attempt_kind_idx').on(t.attemptId, t.kind),
    index('exam_integrity_events_workspace_idx').on(t.workspaceId),
  ],
)
export type ExamIntegrityEventRow = typeof examIntegrityEvents.$inferSelect

/**
 * One oral answer and the rubric mark it received (spec 24/15 ARE-174, ARE-177,
 * ARE-178, ARE-181).
 *
 * The recording is referenced, never stored: `media_ref` names where the device
 * keeps it and `media_deleted_at` says when the bytes went, so deleting a
 * recording leaves the answer, its transcript and its grade intact (ARE-178
 * rule 4). The rubric and the mark are stored as they stood when the mark was
 * given, so editing a rubric never regrades an answer that was already marked
 * (ARE-177 rule 4). `practice` keeps a self-graded practice run out of a
 * teacher's aggregates.
 */
export const examOralAnswers = table(
  'exam_oral_answers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    workspaceId: text('workspace_id').notNull().default('local'),
    /** The question this answer belongs to, which is the card id in a sitting. */
    cardId: integer('card_id').notNull(),
    sectionId: text('section_id').notNull(),
    /** recording, transcript or typed. */
    kind: text('kind').notNull(),
    transcript: text('transcript').notNull().default(''),
    /** Where the device keeps the recording; null for a typed answer. */
    mediaRef: text('media_ref'),
    durationMs: integer('duration_ms'),
    /** keep, after_grading or days (ARE-178). */
    retention: text('retention', { mode: 'json' }).$type<OralRetention>().notNull(),
    recordedAt: text('recorded_at').notNull(),
    /** The rubric as it stood when it was applied to this answer. */
    rubric: text('rubric', { mode: 'json' }).$type<OralRubric>(),
    mark: text('mark', { mode: 'json' }).$type<OralRubricMark>(),
    /** Who marked it; null while it waits for a person. */
    graderId: text('grader_id'),
    gradedAt: text('graded_at'),
    comment: text('comment').notNull().default(''),
    practice: integer('practice', { mode: 'boolean' }).notNull().default(false),
    mediaDeletedAt: text('media_deleted_at'),
  },
  (t) => [
    uniqueIndex('exam_oral_answers_attempt_card_uq').on(t.attemptId, t.cardId),
    index('exam_oral_answers_workspace_idx').on(t.workspaceId),
  ],
)
export type ExamOralAnswerRow = typeof examOralAnswers.$inferSelect

/** A comment, block or page handed to one person to check (spec 09 COL-036). */
export const reviewRequests = table(
  'review_requests',
  {
    id: text('id').primaryKey(),
    /** comment, block or page. */
    targetKind: text('target_kind').notNull(),
    targetId: text('target_id').notNull(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    assigneeId: text('assignee_id').notNull(),
    assignerId: text('assigner_id').notNull(),
    dueAt: integer('due_at'),
    /** requested, accepted, done or declined. */
    state: text('state').notNull(),
    declineReason: text('decline_reason'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [
    index('review_requests_page_idx').on(t.pageId, t.state),
    index('review_requests_assignee_idx').on(t.assigneeId, t.state),
  ],
)
export type ReviewRequestRow = typeof reviewRequests.$inferSelect

/**
 * A deck's change log (spec 10.52 CHS-001): one row per change to the deck's shape, written in
 * plain words at the moment it happened. Append-only, and it deletes with its deck. No row here
 * records a review, a grade or any per-card study state: the log answers what changed in the deck,
 * never who studied what.
 */
export const deckChangeLog = table(
  'deck_change_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    deckId: integer('deck_id')
      .notNull()
      .references(() => decks.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    /** Rendered plain words, frozen at write time: the reader's line, not an event name. */
    summary: text('summary').notNull(),
    count: integer('count').notNull().default(0),
    /** Null for a solo learner's workspace; the view hides the column entirely (CHS-001 rule 3). */
    actorId: text('actor_id'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('deck_change_log_deck_idx').on(t.deckId, t.createdAt)],
)

/**
 * Host-side reach record (spec 10.109 WDN-002): one row per opaque subscriber
 * id a host has served, so a publisher can be told how many people a takedown
 * affects without ever being told who they are. No handle, no name, no address.
 */
export const shareChannelHostSubscribers = table(
  'share_channel_host_subscribers',
  {
    channelId: text('channel_id').notNull(),
    /** Opaque install id generated by the subscriber; never a handle. */
    subscriberId: text('subscriber_id').notNull(),
    firstSeenAt: text('first_seen_at').notNull(),
    lastSeenAt: text('last_seen_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.channelId, t.subscriberId] })],
)

/**
 * A peer review round on a shared page (spec 09 COL-1070 to COL-1075): one author, one to five
 * reviewers, one rubric. The assignment rows themselves are main's `review_requests` (one per
 * reviewer, state machine and inbox included); this table holds only what that model has no place
 * for - the rubric, the named/anonymous mode, the due date and the round's own cancellation.
 */
export const peerReviewRounds = table(
  'peer_review_rounds',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    authorId: text('author_id').notNull(),
    mode: text('mode').$type<'named' | 'anonymous'>().notNull().default('named'),
    dueAt: integer('due_at'),
    /** The rubric as JSON, fixed once the first review lands (spec 09 COL-1071). */
    rubric: text('rubric', { mode: 'json' })
      .$type<{ name: string; comment?: string }[]>()
      .notNull(),
    /**
     * The reviewers, each with the `review_requests` row that carries them into main's review
     * inbox. The round owns the rubric; the request owns the assignment, its state and its due date.
     */
    reviewers: text('reviewers', { mode: 'json' })
      .$type<{ reviewerId: string; requestId: string }[]>()
      .notNull()
      .default([]),
    cancelledAt: integer('cancelled_at'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('peer_review_rounds_page_idx').on(t.pageId, t.createdAt)],
)
export type PeerReviewRoundRow = typeof peerReviewRounds.$inferSelect

/**
 * One reviewer's answer to a round: a draft until submitted, editable for fifteen minutes after,
 * hidden from the author until the author opens it (COL-1072 to COL-1075).
 */
export const peerReviewScores = table(
  'peer_review_scores',
  {
    id: text('id').primaryKey(),
    roundId: text('round_id').notNull(),
    reviewerId: text('reviewer_id').notNull(),
    status: text('status').$type<'draft' | 'submitted' | 'withdrawn'>().notNull().default('draft'),
    scores: text('scores', { mode: 'json' })
      .$type<{ index: number; score: number; comment?: string }[]>()
      .notNull(),
    versionId: text('version_id'),
    submittedAt: integer('submitted_at'),
    openedAt: integer('opened_at'),
    withdrawnAt: integer('withdrawn_at'),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('peer_review_scores_round_idx').on(t.roundId, t.status)],
)
export type PeerReviewScoreRow = typeof peerReviewScores.$inferSelect

/** A turn in of a shared page (spec 09 COL-1080 to COL-1085): the frozen copy plus its history. */
export const pageTurnIns = table('page_turn_ins', {
  id: text('id').primaryKey(),
  assignmentId: text('assignment_id').notNull(),
  pageId: text('page_id').notNull(),
  workspaceId: text('workspace_id').notNull(),
  submittedBy: text('submitted_by').notNull(),
  /** The members the turn in counts for: everyone on the page at that moment. */
  memberIds: text('member_ids', { mode: 'json' }).$type<string[]>().notNull().default([]),
  /** The class's teachers, who read the frozen copy and may split the credit. */
  teacherIds: text('teacher_ids', { mode: 'json' }).$type<string[]>().notNull().default([]),
  /** The page as it read at turn in; the teacher reads this, never the live page. */
  frozen: text('frozen', { mode: 'json' })
    .$type<{
      pageId: string
      versionId: string
      title: string
      markdown: string
      frozenAtMs: number
    }>()
    .notNull(),
  versionId: text('version_id').notNull(),
  state: text('state').$type<'turned_in' | 'withdrawn'>().notNull().default('turned_in'),
  attemptNo: integer('attempt_no').notNull().default(1),
  dueAt: integer('due_at'),
  closesAt: integer('closes_at'),
  zone: text('zone'),
  late: integer('late', { mode: 'boolean' }).notNull().default(false),
  /** A teacher's hand split of the credit, when they made one. */
  credit: text('credit', { mode: 'json' }).$type<{ memberId: string; share: number }[] | null>(),
  submittedAt: integer('submitted_at').notNull(),
  openedAt: integer('opened_at'),
  withdrawnAt: integer('withdrawn_at'),
  reopenedAt: integer('reopened_at'),
})
export type PageTurnInRow = typeof pageTurnIns.$inferSelect

/** A member's name and color in one page workspace (spec 09 COL-1110 to COL-1115). */
export const pageWorkspacePresence = table(
  'page_workspace_presence',
  {
    workspaceId: text('workspace_id').notNull(),
    memberId: text('member_id').notNull(),
    displayName: text('display_name'),
    colorIndex: integer('color_index'),
    young: integer('young', { mode: 'boolean' }).notNull().default(false),
    joinedAt: integer('joined_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    removedAt: integer('removed_at'),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.memberId] })],
)

/**
 * The glossary's terms (spec 18.57, TXM-001 to TXM-008): one row per term in a workspace, keyed by
 * the id the core derives from the document and the folded spelling. The definition, tags, anchor
 * and two-way links are the reader's own words.
 */
export const terms = table(
  'terms',
  {
    workspaceId: text('workspace_id').notNull(),
    id: text('id').notNull(),
    documentId: text('document_id'),
    courseId: text('course_id'),
    term: text('term').notNull(),
    definition: text('definition').notNull().default(''),
    tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
    anchor: text('anchor', { mode: 'json' }).$type<{
      start: number
      end: number
      quote?: string
    } | null>(),
    links: text('links', { mode: 'json' }).$type<string[]>().notNull().default([]),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    index('terms_workspace_idx').on(t.workspaceId, t.updatedAt),
    index('terms_document_idx').on(t.workspaceId, t.documentId),
    index('terms_course_idx').on(t.workspaceId, t.courseId),
  ],
)

/**
 * The billing screen's stored invoices (spec 15, BIL-001, BIL-003, YBS-001). Rows only: this tree has
 * no payment provider, so a row is a record of a charge and never a charge made from the product.
 * Amounts are minor units with the row's currency named (BIL-003 rule 2).
 */
export const invoices = table(
  'invoices',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    number: text('number').notNull(),
    kind: text('kind').notNull().default('invoice'),
    periodStart: text('period_start').notNull(),
    periodEnd: text('period_end').notNull(),
    currency: text('currency').notNull(),
    netMinor: integer('net_minor').notNull().default(0),
    taxMinor: integer('tax_minor').notNull().default(0),
    totalMinor: integer('total_minor').notNull().default(0),
    status: text('status').notNull().default('open'),
    issuedAt: text('issued_at').notNull(),
    dueAt: text('due_at'),
    paidAt: text('paid_at'),
    buyerReference: text('buyer_reference'),
    disputeOpen: integer('dispute_open', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('invoices_number_idx').on(t.workspaceId, t.number),
    index('invoices_workspace_idx').on(t.workspaceId, t.issuedAt),
  ],
)

/**
 * An invoice settled outside the provider (MKP-001 to MKP-003, spec 15.64). One row per assertion; a
 * removal appends a `settlement-reversal` row and never deletes the first, so both events stay.
 * `invoices.paid_at` stays the provider's fact and is never written from here.
 */
export const invoiceSettlements = table(
  'invoice_settlements',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    invoiceId: text('invoice_id')
      .notNull()
      .references(() => invoices.id),
    kind: text('kind').$type<'settlement' | 'settlement-reversal'>().notNull(),
    method: text('method').$type<'bank-transfer' | 'cash' | 'cheque' | 'other'>().notNull(),
    /** Calendar date (YYYY-MM-DD) the money was received. */
    settledOn: text('settled_on').notNull(),
    referenceNote: text('reference_note'),
    actorId: text('actor_id').notNull(),
    recordedAt: text('recorded_at').notNull(),
  },
  (t) => [index('invoice_settlements_invoice_idx').on(t.workspaceId, t.invoiceId, t.recordedAt)],
)
export type InvoiceSettlementRow = typeof invoiceSettlements.$inferSelect

/**
 * A tax exemption claim (TXE-001, spec 15.45). Filed `pending` by the owner with the kind, the
 * issuing authority's identifier and the evidence reference. The outcome is stored, the reasoning
 * is not. `verifiedAt` is the instant a verified claim starts to apply: invoices issued before it
 * keep charging tax.
 */
export const taxExemptionClaims = table(
  'tax_exemption_claims',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    kind: text('kind').notNull(),
    authorityId: text('authority_id').notNull(),
    evidenceRef: text('evidence_ref').notNull(),
    state: text('state').$type<'pending' | 'verified' | 'rejected'>().notNull().default('pending'),
    verifiedAt: text('verified_at'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('tax_exemption_claims_workspace_idx').on(t.workspaceId, t.createdAt)],
)
export type TaxExemptionClaimRow = typeof taxExemptionClaims.$inferSelect

/** One line of a stored invoice (BIL-001): what the charge says it is for. */
export const invoiceLines = table(
  'invoice_lines',
  {
    invoiceId: text('invoice_id')
      .notNull()
      .references(() => invoices.id),
    position: integer('position').notNull(),
    description: text('description').notNull(),
    quantity: integer('quantity').notNull().default(1),
    unitMinor: integer('unit_minor').notNull().default(0),
    amountMinor: integer('amount_minor').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.invoiceId, t.position] })],
)
export type TermRow = typeof terms.$inferSelect

/**
 * Collaboration sessions (spec 09, COL-004, COL-174, COL-1284): one row per page session, with when it
 * opened, when it closed and why. `presence_sessions` holds one row per tab and says who is here now;
 * this table says the session itself happened, which is what makes "ended" a fact with a reason rather
 * than a set of rows that stopped beating.
 *
 * Nothing in this tree writes it yet, and section 6 slice S6-J (LIB-1) recorded that as a decision
 * rather than leaving it ambiguous: the writer is the collaboration session route, which is presence
 * work owned by S6-H, so a plan-sharing slice growing a second presence writer would be the defect
 * this section exists to avoid. The table is defined and migrated and stays empty until that route
 * lands; no rule reads it, and nothing reads a plan share out of it.
 */
export const collabSessions = table(
  'collab_sessions',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id').notNull(),
    openedBy: text('opened_by').notNull(),
    startedAt: integer('started_at').notNull(),
    /** Set when the session closed; null while it is open. */
    closedAt: integer('closed_at'),
    /** 'closed-by-owner' | 'page-deleted' | 'empty' | 'expired' (core `CloseReason`). */
    closeReason: text('close_reason'),
    /** The last event sequence the session reached, so a client cursor is compared without a scan. */
    lastSeq: integer('last_seq').notNull().default(0),
  },
  (t) => [index('collab_sessions_page_idx').on(t.pageId, t.startedAt)],
)

/**
 * Per-content notification overrides (spec 09, COL-455, COL-394, COL-395): a person turning one deck,
 * page or channel down means that one, not the class. `channel` is 'in_app', 'push' or 'none'.
 */
export const notificationRoutes = table(
  'notification_routes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    ownerId: text('owner_id').notNull(),
    /** 'deck' | 'page' | 'channel' | 'room' | 'guild'. */
    contentKind: text('content_kind').notNull(),
    contentKey: text('content_key').notNull(),
    channel: text('channel').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('notification_routes_uq').on(t.ownerId, t.contentKind, t.contentKey),
    index('notification_routes_owner_idx').on(t.ownerId, t.updatedAt),
  ],
)

/**
 * A learner's study-surface state (Chunks, Resurface): one JSON record per learner and surface, with a
 * revision a write must name so two devices cannot overwrite each other. Migration 607.
 */
export const learnerStudyState = table(
  'learner_study_state',
  {
    actorId: text('actor_id').notNull(),
    surface: text('surface').$type<'chunks' | 'resurface'>().notNull(),
    stateJson: text('state_json').notNull(),
    revision: integer('revision').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.actorId, t.surface] })],
)
export type LearnerStudyStateRow = typeof learnerStudyState.$inferSelect
// ==== C7: installed themes from the community library (spec 07.03 MKT-701) ====================
/**
 * One row per installed theme package. The manifest is kept whole so an update can be compared
 * against what was installed, and `previous_*` keeps the version an update replaced, which is what
 * makes a rollback possible inside the window theme-lifecycle.ts sets.
 */
export const onlineThemes = table(
  'online_themes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The manifest's own id, stable across versions of the same theme. */
    themeId: text('theme_id').notNull(),
    name: text('name').notNull(),
    version: text('version').notNull(),
    author: text('author').notNull().default(''),
    license: text('license').notNull().default(''),
    /** The whole manifest, so an update is diffed against what was installed, not a summary. */
    manifest: text('manifest', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    /** The custom properties from tokens.json, name to value. */
    tokens: text('tokens', { mode: 'json' }).$type<Record<string, string>>().notNull(),
    /** True when the package ships an RTL variant. */
    rtl: integer('rtl').notNull().default(0),
    /** The version and manifest an update replaced; null on a first install. */
    previousVersion: text('previous_version'),
    previousManifest: text('previous_manifest', { mode: 'json' }).$type<Record<string, unknown>>(),
    /** The palette that version shipped, so a rollback restores the colours and not only the number. */
    previousTokens: text('previous_tokens', { mode: 'json' }).$type<Record<string, string>>(),
    installedAt: text('installed_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('online_themes_theme_id_idx').on(t.themeId)],
)
export type OnlineThemeRow = typeof onlineThemes.$inferSelect
// ==== end C7 ===================================================================================

// ─── Exam disputes, question flags and certificates (spec 24/14 ARE-166..173, 24.38 ARE-330,
// 24.63 ARE-486..491) ─────────────────────────────────────────────────────────────────────────
// S11's block. Appended rather than slotted beside `examAttempts` so the section's eleven slices do
// not all edit the same lines of this file; the tables are read only through `repos/exam-disputes.ts`
// and `repos/exam-certificates.ts`.

/**
 * One question flagged during or after a sitting (ARE-166). A flag changes no timing, no score and no
 * grade: it is the learner's note to themselves and, on a teacher's exam, a row the teacher can list.
 */
export const examQuestionFlags = table(
  'exam_question_flags',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    workspaceId: text('workspace_id').notNull().default('local'),
    /** The question's id inside the paper (ARE-166 rule 2). */
    cardId: integer('card_id').notNull(),
    /** unclear, suspected_key or check_later. */
    kind: text('kind').notNull(),
    note: text('note').notNull().default(''),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    createdBy: text('created_by').notNull(),
  },
  (t) => [
    index('exam_question_flags_attempt_idx').on(t.attemptId),
    index('exam_question_flags_workspace_idx').on(t.workspaceId),
  ],
)
export type ExamQuestionFlagRow = typeof examQuestionFlags.$inferSelect

/**
 * A dispute on one question of a closed sitting (ARE-167, ARE-330, ARE-470). `creditBefore` is frozen
 * when it is opened, so a later regrade cannot move the baseline the decision is read against.
 */
export const examDisputes = table(
  'exam_disputes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    workspaceId: text('workspace_id').notNull().default('local'),
    cardId: integer('card_id').notNull(),
    /** The question's stable id, so a dispute survives a re-edit of the paper. */
    stableId: text('stable_id'),
    /** open, in_review, decided, withdrawn or escalated (see core `dispute.ts`). */
    state: text('state').notNull().default('open'),
    reason: text('reason').notNull().default(''),
    /** Evidence refs the decider can open. Opaque strings, JSON array. */
    evidence: text('evidence', { mode: 'json' }).$type<string[]>().notNull().default([]),
    /** Credit the question earned when the dispute opened, 0 to 1. */
    creditBefore: real('credit_before').notNull().default(0),
    openedBy: text('opened_by').notNull(),
    openedAt: text('opened_at').notNull(),
    /** The dispute this one appeals, when it is an appeal (ARE-552). */
    appealOf: integer('appeal_of'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('exam_disputes_attempt_idx').on(t.attemptId),
    index('exam_disputes_workspace_state_idx').on(t.workspaceId, t.state),
  ],
)
export type ExamDisputeRow = typeof examDisputes.$inferSelect

/** One decision on a dispute. Append-only: a second look adds a row, it never replaces one (ARE-170). */
export const examDisputeDecisions = table(
  'exam_dispute_decisions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    disputeId: integer('dispute_id')
      .notNull()
      .references(() => examDisputes.id, { onDelete: 'cascade' }),
    /** upheld, rejected or partially_upheld. */
    outcome: text('outcome').notNull(),
    /** Credit the question earns after this decision, and what it earned before. */
    credit: real('credit').notNull(),
    creditBefore: real('credit_before').notNull(),
    reason: text('reason').notNull(),
    decidedBy: text('decided_by').notNull(),
    role: text('role').notNull(),
    decidedAt: text('decided_at').notNull(),
    /** The result versions either side of the decision, so a regrade names what it replaced. */
    resultVersionBefore: integer('result_version_before'),
    resultVersionAfter: integer('result_version_after'),
  },
  (t) => [index('exam_dispute_decisions_dispute_idx').on(t.disputeId)],
)
export type ExamDisputeDecisionRow = typeof examDisputeDecisions.$inferSelect

/**
 * A certificate issued from a closed sitting (ARE-329, ARE-486). The attestation is frozen at issue
 * time, the code is random and unique, and a revocation keeps its class rather than a free-text reason
 * so the public check can state it.
 */
export const examCertificates = table(
  'exam_certificates',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    /** The workspace that issued it. Never part of a public answer. */
    workspaceId: text('workspace_id').notNull().default('local'),
    /** The random verification code, normalised (ARE-486 rule 1). */
    code: text('code').notNull(),
    examNameEn: text('exam_name_en').notNull(),
    examNameAr: text('exam_name_ar').notNull(),
    /** The issuer's public name only (ARE-486 rule 2). */
    issuerName: text('issuer_name').notNull(),
    /** The stored score at issue time, with its denominator (ARE-327 rule 2). */
    points: real('points').notNull(),
    maxPoints: real('max_points').notNull(),
    fraction: real('fraction').notNull(),
    /** single_sitting, best_of_paper or latest_of_paper. */
    rule: text('rule').notNull(),
    /** The result version the attestation was taken from. */
    resultVersion: integer('result_version'),
    issuedAt: text('issued_at').notNull(),
    issuedBy: text('issued_by').notNull(),
    /** issued or revoked. */
    state: text('state').notNull().default('issued'),
    revokedAt: text('revoked_at'),
    /** score_changed, withdrawn_by_holder or issuer_revoked (ARE-486 rule 4). */
    revocationClass: text('revocation_class'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('exam_certificates_code_uq').on(t.code),
    index('exam_certificates_attempt_idx').on(t.attemptId),
    index('exam_certificates_workspace_idx').on(t.workspaceId),
  ],
)
export type ExamCertificateRow = typeof examCertificates.$inferSelect

/**
 * Server side capture queue (spec 17.08 CRL-007, migration 629). Order is `queued_at`; a user retry
 * rewrites it to just before the oldest waiting item, an automatic retry leaves it alone.
 */
export const captureQueue = table(
  'capture_queue',
  {
    id: text('id').primaryKey(),
    /** The actor that queued it. Every read and write is scoped to it. */
    account: text('account').notNull(),
    /** The client's own id for the capture, so a resend is the same row. */
    clientId: text('client_id').notNull(),
    path: text('path').notNull(),
    /** Where the body is kept; the queue never holds the body itself. */
    bodyRef: text('body_ref').notNull(),
    attempts: integer('attempts').notNull().default(0),
    /** queued, sending, done or parked. */
    state: text('state').notNull().default('queued'),
    /** The last error code, set when the item parks. */
    parkedReason: text('parked_reason'),
    queuedAt: text('queued_at').notNull(),
    nextAttemptAt: text('next_attempt_at').notNull(),
  },
  (t) => [
    uniqueIndex('capture_queue_client_uq').on(t.account, t.clientId),
    index('capture_queue_order_idx').on(t.account, t.state, t.queuedAt),
  ],
)
export type CaptureQueueRow = typeof captureQueue.$inferSelect

/**
 * The image a capture keeps (migration 632, spec 17.05 OCR-001 rule 2). The bytes are base64 text
 * for the reason `form_upload_blobs` is: the schema has no blob column type. `clientId` is the
 * outbox key, so a retried upload returns the row it already made.
 */
export const captureAttachments = table(
  'capture_attachments',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    captureId: integer('capture_id')
      .notNull()
      .references(() => quickCaptures.id, { onDelete: 'cascade' }),
    clientId: text('client_id').notNull(),
    mimeType: text('mime_type').notNull(),
    byteSize: integer('byte_size').notNull(),
    sha256: text('sha256').notNull(),
    dataBase64: text('data_base64').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('capture_attachments_client_uq').on(t.clientId),
    index('capture_attachments_capture_idx').on(t.captureId),
  ],
)
export type CaptureAttachmentRow = typeof captureAttachments.$inferSelect

/**
 * Handwriting that may be searched (migration 665, SRCH-1, spec 18/17 LSR-005). A notebook is searchable only after
 * the reader opted it in; opting out deletes its recognized text. Derived and per device, never synced.
 */
export const inkSearchOptin = table(
  'ink_search_optin',
  {
    ownerType: text('owner_type').notNull(),
    ownerId: text('owner_id').notNull(),
    optedInAt: text('opted_in_at').notNull(),
  },
  (t) => [uniqueIndex('ink_search_optin_owner_uq').on(t.ownerType, t.ownerId)],
)
export type InkSearchOptinRow = typeof inkSearchOptin.$inferSelect

/** One row per recognized ink page: a re-run replaces the row, and a page that is gone takes its text with it. */
export const inkRecognizedPages = table(
  'ink_recognized_pages',
  {
    pageKey: text('page_key').primaryKey(),
    ownerType: text('owner_type').notNull(),
    ownerId: text('owner_id').notNull(),
    pageNo: integer('page_no').notNull().default(0),
    text: text('text').notNull(),
    confidence: real('confidence').notNull(),
    modelVersion: text('model_version').notNull(),
    recognizedAt: text('recognized_at').notNull(),
  },
  (t) => [index('ink_recognized_pages_owner_idx').on(t.ownerType, t.ownerId)],
)
export type InkRecognizedPageRow = typeof inkRecognizedPages.$inferSelect

/* -------------------------------------------------------------------------------------------------
 * Course authoring (spec 20.22 LMS-216..220, 20.26 LMS-241..245; migration 667, section 6 slice I).
 *
 * The rules for every table here live in `@learning-hub/core/courses` (`changelog.ts`,
 * `release-note.ts`, `feedback.ts`); these rows are what those rules read and write. Nothing in this
 * block decides a rule: a changelog line is built from a stored change, a release note keeps the
 * earlier texts it replaced, and a feedback note keeps the state the learner and the author moved it
 * through.
 * ---------------------------------------------------------------------------------------------- */

/**
 * One change to a course, as the changelog reads it back (LMS-241..244). `before`/`after` are the
 * values the line shows around its arrow, kept as JSON because a field can be a number, a list or a
 * word; `label` is data and is escaped at render, never stored as markup.
 */
export const courseChangelogEntries = table(
  'course_changelog_entries',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    courseId: text('course_id').notNull(),
    /** The course edition the change belongs to; a changelog is per edition. */
    edition: text('edition').notNull(),
    entity: text('entity').notNull(),
    kind: text('kind').notNull(),
    key: text('key').notNull(),
    label: text('label').notNull(),
    field: text('field'),
    before: text('before', { mode: 'json' }).$type<unknown>(),
    after: text('after', { mode: 'json' }).$type<unknown>(),
    detailFrom: text('detail_from'),
    detailTo: text('detail_to'),
    at: text('at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    index('course_changelog_course_idx').on(t.workspaceId, t.courseId, t.edition, t.at),
  ],
)
export type CourseChangelogRow = typeof courseChangelogEntries.$inferSelect

/**
 * An author's release note (LMS-245). `history` keeps every text an edit replaced, oldest first, so
 * a learner who read the earlier note is never shown a different story; the ten minute edit window
 * is enforced by `editNote`, not by a column.
 */
export const courseReleaseNotes = table(
  'course_release_notes',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    courseId: text('course_id').notNull(),
    edition: text('edition').notNull(),
    body: text('body').notNull(),
    locale: text('locale').notNull(),
    at: integer('at').notNull(),
    history: text('history', { mode: 'json' })
      .$type<{ body: string; at: number }[]>()
      .notNull()
      .default([]),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    uniqueIndex('course_release_notes_edition_uq').on(t.workspaceId, t.courseId, t.edition),
  ],
)
export type CourseReleaseNoteRow = typeof courseReleaseNotes.$inferSelect

/**
 * A learner's note to a course author (LMS-216..218): plain text, one kind, the edition they were
 * reading, and the state it moved through. `shareName` is the learner's own choice, so anonymous is
 * the default and `authorSees` never guesses.
 */
export const courseFeedbackNotes = table(
  'course_feedback_notes',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    courseId: text('course_id').notNull(),
    unitId: text('unit_id').notNull(),
    edition: text('edition').notNull(),
    learnerId: text('learner_id').notNull(),
    kind: text('kind').notNull(),
    body: text('body').notNull(),
    state: text('state').notNull().default('pending'),
    /** Epoch milliseconds, the unit the rule module counts in. */
    at: integer('at').notNull(),
    shareName: integer('share_name', { mode: 'boolean' }).notNull().default(false),
    readAt: integer('read_at'),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    index('course_feedback_course_idx').on(t.workspaceId, t.courseId, t.at),
    index('course_feedback_learner_idx').on(t.workspaceId, t.learnerId, t.at),
  ],
)
export type CourseFeedbackNoteRow = typeof courseFeedbackNotes.$inferSelect

/** An author's single reply to one note, to that learner only (LMS-218). */
export const courseFeedbackReplies = table(
  'course_feedback_replies',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    noteId: text('note_id').notNull(),
    authorId: text('author_id').notNull(),
    body: text('body').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    uniqueIndex('course_feedback_replies_note_uq').on(t.workspaceId, t.noteId),
  ],
)
export type CourseFeedbackReplyRow = typeof courseFeedbackReplies.$inferSelect

/**
 * Notes on one unit, kind and edition merged into one issue (LMS-220). `noteIds` is the merge, so
 * closing an issue keeps every note it holds; the row never deletes a note.
 */
export const courseFeedbackIssues = table(
  'course_feedback_issues',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    courseId: text('course_id').notNull(),
    unitId: text('unit_id').notNull(),
    kind: text('kind').notNull(),
    edition: text('edition').notNull(),
    noteIds: text('note_ids', { mode: 'json' }).$type<string[]>().notNull().default([]),
    state: text('state').notNull().default('open'),
    reason: text('reason'),
    at: integer('at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    index('course_feedback_issues_unit_idx').on(t.workspaceId, t.courseId, t.unitId),
  ],
)
export type CourseFeedbackIssueRow = typeof courseFeedbackIssues.$inferSelect

/* -------------------------------------------------------------------------------------------------
 * Reporting a wrong marked answer (spec 20.22 LMS-219; migration 668, section 6 slice I).
 *
 * The report carries the item, the bank version the learner answered and their own answer, and it
 * moves no mark by itself. An accepted report records a correction for new attempts; released marks
 * follow the released-marks rule, which the caller states as a number it is allowed to re-mark.
 * ---------------------------------------------------------------------------------------------- */

export const itemReports = table(
  'item_reports',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    itemId: text('item_id').notNull(),
    /** The bank version the learner answered, so a later fix does not rewrite history. */
    bankVersion: integer('bank_version').notNull(),
    learnerId: text('learner_id').notNull(),
    answer: text('answer').notNull(),
    state: text('state').notNull().default('sent'),
    at: integer('at').notNull(),
    /** The bank owner the report routes to, resolved when it is sent (LMS-219 rule 2). */
    bankOwnerId: text('bank_owner_id'),
    /** When the learner was told the outcome, so they hear it once (LMS-219 rule 4). */
    outcomeSeenAt: integer('outcome_seen_at'),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    index('item_reports_item_idx').on(t.workspaceId, t.itemId, t.at),
    index('item_reports_state_idx').on(t.workspaceId, t.state, t.at),
  ],
)
export type ItemReportRow = typeof itemReports.$inferSelect

/** A correction accepted from one report (LMS-219 rule 3). One per report, never edited. */
export const itemCorrections = table(
  'item_corrections',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    itemId: text('item_id').notNull(),
    correct: text('correct').notNull(),
    at: integer('at').notNull(),
    fromReportId: text('from_report_id').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    uniqueIndex('item_corrections_report_uq').on(t.workspaceId, t.fromReportId),
  ],
)
export type ItemCorrectionRow = typeof itemCorrections.$inferSelect

/**
 * Property conversions an author may undo (DBS-064): one row per conversion, holding the undo entry
 * the rule built. `undo` is that entry verbatim, so undoing needs no second rule.
 */
export const dbPropertyConversions = table('db_property_conversions', {
  id: text('id').primaryKey(),
  workspaceId: text('workspace_id').notNull(),
  databaseId: text('database_id').notNull(),
  propertyId: text('property_id').notNull(),
  fromType: text('from_type').notNull(),
  toType: text('to_type').notNull(),
  undo: text('undo', { mode: 'json' })
    .$type<import('@learning-hub/core/databases/convert').ConversionUndo>()
    .notNull(),
  at: integer('at').notNull(),
  undoneAt: integer('undone_at'),
})

/**
 * Plan shares (spec 19.14, PLN-230 to PLN-237): the row behind a link that lets another person
 * open one study plan, and the row that withdraws it. The rules live in
 * `packages/core/src/share/plan-share.ts`; this table is the storage they describe.
 *
 * The shape cannot hold a view count, a last-viewed time, an IP or a per-person viewer table
 * (PLN-237 rule 2). `copy_count` is a total with no identity (PLN-237 rule 5) and `token_hash` is
 * the sha256 of the token, so a leaked table cannot be turned back into a working link.
 * A withdrawal never deletes the row: `revoked_at` keeps the token hash reserved (PLN-234 rule 1).
 */
export const planShares = table(
  'plan_shares',
  {
    id: text('id').primaryKey(),
    /** `study_plans.id`: the saved weekly plan this share points at. */
    planId: integer('plan_id').notNull(),
    ownerId: text('owner_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    /** 'link' | 'invite' (core `PlanShareVisibility`). */
    visibility: text('visibility').$type<'link' | 'invite'>().notNull(),
    groupId: text('group_id'),
    /** 'countdown' | 'plan' (core `PlanShareMode`). */
    mode: text('mode').$type<'countdown' | 'plan'>().notNull(),
    includeExamDate: integer('include_exam_date', { mode: 'boolean' }).notNull().default(false),
    includeTargets: integer('include_targets', { mode: 'boolean' }).notNull().default(false),
    allowCopy: integer('allow_copy', { mode: 'boolean' }).notNull().default(false),
    copyCount: integer('copy_count').notNull().default(0),
    /** Every real countdown/plan switch, with its time (PLN-235 rule 8). JSON, read as `ScopeChange[]`. */
    scopeChanges: text('scope_changes', { mode: 'json' })
      .$type<{ at: number; from: string; to: string }[]>()
      .notNull(),
    createdAt: integer('created_at').notNull(),
    revokedAt: integer('revoked_at'),
    /** 'owner' | 'owner_deleted' | 'plan_deleted' | 'group_deleted' (core `ShareRevokeReason`). */
    revokedReason: text('revoked_reason'),
  },
  (t) => [
    uniqueIndex('plan_shares_token_uq').on(t.tokenHash),
    index('plan_shares_plan_idx').on(t.planId),
    index('plan_shares_owner_idx').on(t.ownerId),
  ],
)
export type PlanShareRow = typeof planShares.$inferSelect

/**
 * One named recipient's permission to open a plan share (spec 19.14, PLN-231): an expiry, a state
 * and nothing granted until the named person accepts. The handle is stored exactly as the owner
 * typed it, because that is what the owner sees later (PLN-237 rule 4); comparison goes through
 * `normalizeHandle` in core, never through this column.
 */
export const planShareInvites = table(
  'plan_share_invites',
  {
    id: text('id').primaryKey(),
    shareId: text('share_id')
      .notNull()
      .references(() => planShares.id, { onDelete: 'cascade' }),
    recipientHandle: text('recipient_handle').notNull(),
    /** 'pending' | 'accepted' | 'revoked' | 'expired' (core `InviteState`). */
    state: text('state').$type<'pending' | 'accepted' | 'revoked' | 'expired'>().notNull(),
    createdAt: integer('created_at').notNull(),
    expiresAt: integer('expires_at').notNull(),
    acceptedAt: integer('accepted_at'),
    acceptedBy: text('accepted_by'),
    /** Set by a re-scope after acceptance (PLN-231 rule 7). Null means the share's own mode. */
    modeOverride: text('mode_override').$type<'countdown' | 'plan'>(),
  },
  (t) => [index('plan_share_invites_share_idx').on(t.shareId)],
)
export type PlanShareInviteRow = typeof planShareInvites.$inferSelect

/**
 * One row per account per onboarding tip (spec 13.1328 replay, 13.1339 reset; COL-151 rule 10).
 *
 * A tip is shown, can be silenced for good, can be replayed on request and can be reset in one
 * action. Those four facts need to outlive a reload, so they live here rather than in the browser:
 * a silenced tip that comes back after a restart is the defect the rule exists to prevent. The row
 * is keyed by the account and not by the workspace, because a person who joins twenty workspaces
 * sees the welcome checklist once.
 *
 * The rules are in `packages/core/src/onboarding-tips/tips.ts`; this table only remembers.
 */
export const onboardingTips = table(
  'onboarding_tips',
  {
    ownerId: text('owner_id').notNull(),
    tipId: text('tip_id').notNull(),
    seenCount: integer('seen_count').notNull().default(0),
    lastSeenAt: text('last_seen_at'),
    /** Set while the tip is silenced; cleared by a replay or a reset. */
    silencedAt: text('silenced_at'),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.tipId] })],
)
export type OnboardingTipRow = typeof onboardingTips.$inferSelect

/**
 * One operator console attempt and the record it produced (spec 15.13 SUP-003, spec 27.18
 * ENC-178). Number 674. No column here can hold a secret value: the console refuses a
 * secret-shaped parameter before the row is built, and the table has nowhere to put one.
 */
export const operatorActions = table('operator_actions', {
  id: text('id').primaryKey(),
  actor: text('actor').notNull(),
  target: text('target').notNull(),
  action: text('action').notNull(),
  reason: text('reason').notNull(),
  allowed: integer('allowed').notNull(),
  params: text('params', { mode: 'json' })
    .$type<Record<string, string | number | boolean>>()
    .notNull(),
  at: integer('at').notNull(),
})

// ─── The workspace subscription row (SUB-1, spec 15.61 to 15.63, 15.76, 15.93) ──────────────

/**
 * The workspace's subscription: the one row that says whether we charge again and when.
 *
 * Before this table the tree held entitlements only (a plan id, its grants and its restrictions), so
 * a period end had no home and eight billing modules could not be wired: cancellation had nothing to
 * end "at the period's end", the pause pair had no resume date, the trial and renewal reminders had
 * no end and no renewal date, and the period switch had no current period to leave. This row is that
 * single source: `packages/core/src/billing/subscription-row.ts` turns it into each module's own
 * input, and nothing else may answer "will we charge you again, and when".
 *
 * Deliberately absent (PLN-005): a price, a discount, a spend meter, a provider reference and a
 * dispute path. The row carries the period, not the money, which is why `billing-period.ts` still
 * has no price to quote and its caller says so instead of inventing one.
 *
 * Device-local by design (sync.ts SKIP_TABLES), like `workspace_entitlements`: hosted billing state
 * is mirrored per device, and merging two devices' rows could let a stale copy restore a renewal the
 * owner cancelled.
 */
export const workspaceSubscriptions = table(
  'workspace_subscriptions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The local app has one workspace; the column exists so hosted rows join later. */
    workspaceId: text('workspace_id').notNull().default('local'),
    planId: text('plan_id').notNull(),
    /** `trialing`, `active`, `paused`, `cancelled` or `ended` (SUB-1's own states). */
    state: text('state').notNull().default('active'),
    /** `monthly` or `annual`: the period the pause and the switch count in. */
    billingPeriod: text('billing_period').notNull().default('monthly'),
    /** The first instant of the paid period. */
    periodStart: text('period_start').notNull(),
    /** The instant the paid terms end: what a cancellation ends at (CNL-001). */
    periodEnd: text('period_end').notNull(),
    /** The date the provider charges again; null once renewal has stopped (RNM-001). */
    renewalAt: text('renewal_at'),
    /** The trial's own window, so the two trial mails have an end to count back from (TRI-003). */
    trialStartedAt: text('trial_started_at'),
    trialEndsAt: text('trial_ends_at'),
    /** Which trial mails went out, so a trial gets two and no more. */
    trialRemindersSent: text('trial_reminders_sent', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default([]),
    /** Renewal stopped, the period still runs (CNL-001 rule 2). */
    cancelAtPeriodEnd: integer('cancel_at_period_end', { mode: 'boolean' })
      .notNull()
      .default(false),
    cancelledAt: text('cancelled_at'),
    /** The optional reason choice from `cancellation-reason.ts`; the free text stays on the event. */
    cancelReason: text('cancel_reason'),
    /** Where a pause ends and the charge resumes (PSB-001). */
    pauseUntil: text('pause_until'),
    pausedAt: text('paused_at'),
    /** When the resume notice went out, so it goes once (PSB-003 rule 1). */
    resumeNoticedAt: text('resume_noticed_at'),
    /** The renewal instant the last reminder was sent for (RNM-002 rule 2). */
    lastRemindedFor: text('last_reminded_for'),
    /** Seats the period is billed for; the seat limit itself comes from the entitlements. */
    seats: integer('seats').notNull().default(1),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('workspace_subscriptions_workspace_uq').on(t.workspaceId)],
)

export type WorkspaceSubscriptionRow = typeof workspaceSubscriptions.$inferSelect

// ─── The kept cleaned source (SNAP-1, spec 17.09 CNV-008) ───────────────────────────────────

/**
 * The cleaned source a capture keeps, and the day it goes.
 *
 * A degraded capture always keeps its cleaned source, a lossy one keeps it only when the workspace
 * turned the setting on, and the snapshot is capped at 8 MB and expires thirty days after it was
 * kept (`packages/core/src/convert/snapshot.ts` holds those rules). This is a privacy surface, so
 * the row is device-local (sync.ts SKIP_TABLES): the page a person captured is not carried to
 * another device by a sync merge, and a deleted snapshot cannot come back from a peer's copy.
 *
 * `snapshot_expires_at` is stored rather than recomputed, so changing the retention constant later
 * cannot shorten or extend a snapshot that already exists.
 */
export const captureSourceSnapshots = table(
  'capture_source_snapshots',
  {
    /** The capture this cleaned source belongs to: one snapshot per capture. */
    captureId: integer('capture_id').primaryKey(),
    workspaceId: text('workspace_id').notNull().default('local'),
    /** The cleaned HTML, capped by `snapshotCapped`. */
    sourceSnapshot: text('source_snapshot').notNull(),
    /** Its size in bytes, so the screen can say what is stored without reading the document. */
    snapshotBytes: integer('snapshot_bytes').notNull(),
    keptAt: text('kept_at').notNull(),
    /** Exactly thirty days after `keptAt`; the purge deletes at or after this instant. */
    snapshotExpiresAt: text('snapshot_expires_at').notNull(),
  },
  (t) => [index('capture_source_snapshots_expiry_idx').on(t.snapshotExpiresAt)],
)

export type CaptureSourceSnapshotRow = typeof captureSourceSnapshots.$inferSelect

/**
 * The per-workspace opt-in for keeping a cleaned source (SNAP-1). Default off, and the row is the
 * only place the choice lives: the screen, the write path and the conversion all read it here.
 */
export const captureSnapshotSettings = table('capture_snapshot_settings', {
  workspaceId: text('workspace_id').primaryKey(),
  /** Off by default: a lossy conversion keeps nothing until the person says so. */
  keepSource: integer('keep_source', { mode: 'boolean' }).notNull().default(false),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  /** The member who changed it, so the choice has an author. */
  updatedBy: text('updated_by'),
})

export type CaptureSnapshotSettingRow = typeof captureSnapshotSettings.$inferSelect

/**
 * One row per deleted snapshot (SNAP-1): what went, when, and why. The retention job writes
 * `thirty-days` and the person writes `person`, so "did the purge run" and "did they delete it
 * earlier" are both answerable after the bytes are gone.
 */
export const captureSnapshotPurges = table(
  'capture_snapshot_purges',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    captureId: integer('capture_id').notNull(),
    /** How many bytes were deleted, so the audit says what went and not only that something did. */
    snapshotBytes: integer('snapshot_bytes').notNull(),
    purgedAt: text('purged_at').notNull(),
    /** `thirty-days` for the job, `person` for a reader who deleted it earlier. */
    reason: text('reason').notNull(),
    /** A member id, or `system` for the retention job. */
    actor: text('actor').notNull(),
  },
  (t) => [index('capture_snapshot_purges_capture_idx').on(t.captureId)],
)

export type CaptureSnapshotPurgeRow = typeof captureSnapshotPurges.$inferSelect

/**
 * Ink regions (migration 673, spec 18.55 ZNE-001..008): a labelled rectangle on an ink page, in page fractions.
 * Stored with the page it marks (`pageKey` is `ink_pages.page_key`), so the same region means the same place
 * at any page size. `deletedAt` is a tombstone: sync carries the removal and undo restores the same id.
 */
export const inkRegions = table(
  'ink_regions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pageKey: text('page_key').notNull(),
    regionKey: text('region_key').notNull(),
    label: text('label').notNull(),
    kind: text('kind').notNull().default('text'),
    x: real('x').notNull(),
    y: real('y').notNull(),
    w: real('w').notNull(),
    h: real('h').notNull(),
    /** Recognised or typed text inside the region, searched for the kinds that read their text. */
    text: text('text').notNull().default(''),
    noteIdsJson: text('note_ids_json').notNull().default('[]'),
    authorId: text('author_id').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('ink_regions_key_uq').on(t.pageKey, t.regionKey),
    index('ink_regions_page_idx').on(t.pageKey),
  ],
)
export type InkRegionRow = typeof inkRegions.$inferSelect

/**
 * A shared study plan copied into the viewer's own account (PLN-232 rules 4 and 5, LIB-1).
 *
 * Deliberately has no share id, source plan id or sharer id: a copy belongs to the viewer and
 * cannot be traced back to the link it came from. `blocks` is the titles and per-day targets the
 * viewer was allowed to see, nothing the owner left out.
 */
export const planCopies = table(
  'plan_copies',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id').notNull(),
    title: text('title').notNull(),
    courseName: text('course_name'),
    blocks: text('blocks', { mode: 'json' })
      .$type<{ title: string; dailyTarget: number | null }[]>()
      .notNull(),
    examDate: text('exam_date'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('plan_copies_owner_idx').on(t.ownerId)],
)
export type PlanCopyRow = typeof planCopies.$inferSelect

/**
 * A sound or scene pack published to the pack marketplace (AUDIO-1, spec 08 file 35 and 38xx).
 * One row per pack id: the version number readers compare, the state a withdrawal sets and the
 * author the update rules hold fixed. The manifests live in `audio_pack_versions`.
 */
export const audioPackListings = table('audio_pack_listings', {
  packId: text('pack_id').primaryKey(),
  workspaceId: text('workspace_id').notNull().default('local'),
  kind: text('kind').notNull(),
  name: text('name').notNull(),
  author: text('author').notNull(),
  license: text('license').notNull(),
  currentVersion: integer('current_version').notNull(),
  /** `available`, `withdrawn` or `withdrawn_safety` (AMB-3803). */
  state: text('state').notNull().default('available'),
  withdrawnAt: text('withdrawn_at'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})
export type AudioPackListingRow = typeof audioPackListings.$inferSelect

/** Every accepted version of a listing, with the measurements the update rules compare. */
export const audioPackVersions = table(
  'audio_pack_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    packId: text('pack_id').notNull(),
    version: integer('version').notNull(),
    manifest: text('manifest').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    peakDb: real('peak_db').notNull(),
    maxTransientDb: real('max_transient_db').notNull(),
    loopPoints: text('loop_points').notNull().default('{}'),
    /** The one-line change note the details show, or null for a first version (AMB-3802 rule 6). */
    changeNote: text('change_note'),
    publishedAt: text('published_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('audio_pack_versions_key_uq').on(t.packId, t.version)],
)
export type AudioPackVersionRow = typeof audioPackVersions.$inferSelect

/**
 * The newest write of each account-scope setting (SET-2, migration 696). One row per account and
 * setting id: the value as the settings shell encodes it, the device that wrote it and the server
 * clock time it was accepted. Device-scope settings never get a row (the registry keeps them off
 * sync), and the table is server-local (sync.ts SKIP_TABLES) because it is the sync log itself.
 */
export const settingsSyncWrites = table(
  'settings_sync_writes',
  {
    accountId: text('account_id').notNull(),
    key: text('key').notNull(),
    value: text('value').notNull(),
    device: text('device').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.accountId, t.key] }),
    index('settings_sync_writes_at_idx').on(t.accountId, t.at),
  ],
)

export type SettingsSyncWriteRow = typeof settingsSyncWrites.$inferSelect

// ─── Learner placement (LMS-081, spec 20.7) ───────────────────────────────────────────────────

/**
 * One placement check a learner took in one course. A retake adds a row and the newest row is the
 * placement; the earlier rows stay as history (LMS-081 rule 5). A skipped check writes no row at
 * all (rule 8), so a row is always a check that was taken. There is no mark and no grade here: the
 * row holds the count of right answers, the number of items and the unit the plan starts at.
 * Number 687.
 */
export const placementResults = table(
  'placement_results',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: text('user_id').notNull(),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    correctCount: integer('correct_count').notNull(),
    itemCount: integer('item_count').notNull(),
    /** The unit the plan starts at; null only if the unit row was removed after the check. */
    placedUnitId: integer('placed_unit_id'),
    /** Per unit: slug, items asked, items right, whether it was shown. */
    perUnit: text('per_unit', { mode: 'json' })
      .$type<{ unit: string; asked: number; right: number; shown: boolean }[]>()
      .notNull(),
    /** The bank version the items came from, so the result says which check it was. */
    bankVersion: integer('bank_version'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('placement_results_user_course_idx').on(t.userId, t.courseId, t.createdAt)],
)
export type PlacementResultRow = typeof placementResults.$inferSelect

// ─── Section 6 slice S6-AJ: page shell readers (spec 04.44, 05.17, 05.34, 05 KNW-510) ─────────

/**
 * The last check of one external address in one workspace (KNW-510). Keyed by the normalized
 * address, so two spellings of one link share the 14 day recheck window. The state is the closed
 * list in core `links/external-check.ts`; the final address is kept so a cross-host redirect can be
 * flagged without a second fetch.
 */
export const externalLinkChecks = table(
  'external_link_checks',
  {
    workspaceId: text('workspace_id').notNull(),
    url: text('url').notNull(),
    host: text('host').notNull(),
    state: text('state').notNull(),
    finalUrl: text('final_url'),
    checkedAt: integer('checked_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.url] }),
    index('external_link_checks_host_idx').on(t.workspaceId, t.host, t.checkedAt),
  ],
)

/**
 * One person's home preferences in one workspace (PGS-550, PGS-551): the section layout they
 * arranged, their landing choice and the workspace notes they dismissed. Per person, so a shared
 * workspace never forces one member's home on another.
 */
export const homePrefs = table(
  'home_prefs',
  {
    workspaceId: text('workspace_id').notNull(),
    actorId: text('actor_id').notNull(),
    layout: text('layout', { mode: 'json' }).$type<unknown>().notNull().default([]),
    landing: text('landing', { mode: 'json' }).$type<unknown>().notNull().default({}),
    dismissedNoteIds: text('dismissed_note_ids', { mode: 'json' })
      .$type<readonly string[]>()
      .notNull()
      .default([]),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.actorId] })],
)

/**
 * The one workspace note an admin pins on every member's home (PGS-553). One row per workspace: a
 * new note replaces the old one, and its new id shows it again to people who dismissed the last.
 */
export const workspaceHomeNotes = table('workspace_home_notes', {
  workspaceId: text('workspace_id').primaryKey(),
  id: text('id').notNull(),
  text: text('text').notNull(),
  link: text('link'),
  authorId: text('author_id').notNull(),
  createdAt: integer('created_at').notNull(),
  expiresAt: integer('expires_at'),
  showToGuests: integer('show_to_guests', { mode: 'boolean' }).notNull().default(false),
})

/**
 * The workspace's human readable id format and its never-reused counter (KNW-480). The counter
 * only moves forward, so a purged page's number is never handed out again (rule 6).
 */
export const workspaceHumanIds = table('workspace_human_ids', {
  workspaceId: text('workspace_id').primaryKey(),
  /** Null until the workspace picks a format; pages keep ULID-only ids till then. */
  format: text('format', { mode: 'json' }).$type<
    { kind: 'prefix'; prefix: string } | { kind: 'timestamp' }
  >(),
  counter: integer('counter').notNull().default(0),
  updatedAt: integer('updated_at').notNull(),
})

/**
 * The plan history (PLN-186): one row per kept entry. Created by migration 553; declared here so the
 * backup and restore whitelist covers it (a table the schema does not know is left out of a backup).
 */
export const planHistory = table(
  'plan_history',
  {
    seq: integer('seq').primaryKey().notNull(),
    day: text('day').notNull(),
    kind: text('kind').notNull(),
    summary: text('summary').notNull(),
    counts: text('counts').notNull(),
    linkDay: text('link_day').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('plan_history_day_idx').on(t.day)],
)

/**
 * Reminder catch-up dismissals (RMD-005). Created by migration 566; declared here so the backup
 * envelope lists it. Device-local like the sync skip list: a read marker on the device that showed the group.
 */
export const reminderCatchupAcks = table(
  'reminder_catchup_acks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    reminderKey: text('reminder_key').notNull(),
    dueAt: text('due_at').notNull(),
    acknowledgedAt: text('acknowledged_at').notNull(),
  },
  (t) => [
    uniqueIndex('reminder_catchup_acks_key_idx').on(t.reminderKey, t.dueAt),
    index('reminder_catchup_acks_ack_idx').on(t.acknowledgedAt),
  ],
)
/**
 * The text layer of a page, native or recognized (spec 18/15 TLR-003; migration 701).
 *
 * One row per revision, so a re-run keeps the layer a highlight was anchored in. `boxes_json` holds
 * word boxes in unrotated page space, which is why a rotation or a crop never rewrites them
 * (TLR-003 rule 2). `stale_at_ms` is set when the page changed under the layer (TLR-008). A page id
 * is the reader's page identifier, which is a string in the document's own page list.
 */
export const pageTextLayers = table(
  'page_text_layers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pageId: text('page_id').notNull(),
    kind: text('kind').notNull(),
    text: text('text').notNull(),
    boxesJson: text('boxes_json', { mode: 'json' }).$type<unknown[]>().notNull(),
    revision: integer('revision').notNull().default(0),
    staleAtMs: integer('stale_at_ms'),
    modelVersion: text('model_version'),
    confidence: real('confidence'),
    rtl: integer('rtl').notNull().default(0),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    index('page_text_layers_page_idx').on(t.pageId),
    index('page_text_layers_stale_idx').on(t.staleAtMs),
  ],
)
export type PageTextLayerRow = typeof pageTextLayers.$inferSelect
// ==== T2: import batches (spec 19.08; plan sharing is section 6's S6-J, above) ===================
/**
 * One task import (19.08, PLN-174). `createdIdsJson` and `filledIdsJson` are what an undo acts on, so
 * it never has to match on titles; `undoneAt` is set once and kept, so a second undo does nothing.
 */
export const importBatches = table('import_batches', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  /** 'tasks' — the only kind today. */
  kind: text('kind').notNull(),
  rowCount: integer('row_count').notNull(),
  createdIdsJson: text('created_ids_json', { mode: 'json' })
    .$type<string[]>()
    .notNull()
    .default([]),
  filledIdsJson: text('filled_ids_json', { mode: 'json' }).$type<string[]>().notNull().default([]),
  createdAt: integer('created_at').notNull(),
  undoneAt: integer('undone_at'),
})
export type ImportBatchRow = typeof importBatches.$inferSelect
// ==== end T2 ===================================================================================
// ==== T713: subject skill graph (spec 05.26 KNW-351, the editor behind core/knowledge-space/skill-graph) ====
/**
 * A subject the person draws a skill graph for. This is the authoring graph, separate from the live
 * `skills` / `skill_edges` tables that drive mastery and unlocking: those have integer ids and no
 * subject, and a drawing someone is still editing must not move what a learner is unlocked for.
 */
export const skillSubjects = table(
  'skill_subjects',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    name: text('name').notNull(),
    /** The name in `normalizePageTarget` form, so two subjects cannot differ only by case or spacing. */
    normalizedName: text('normalized_name').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('skill_subjects_user_name_idx').on(t.userId, t.normalizedName)],
)
export type SkillSubjectRow = typeof skillSubjects.$inferSelect

/** A node. The id is text, minted once and never reused, even after the node is deleted (KNW-351). */
export const skillGraphNodes = table(
  'skill_graph_nodes',
  {
    id: text('id').primaryKey(),
    subjectId: text('subject_id')
      .notNull()
      .references(() => skillSubjects.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    /** Normalized title, unique within a subject. `checkNode` decides; the index is the backstop. */
    normalizedTitle: text('normalized_title').notNull(),
    description: text('description'),
    teachesJson: text('teaches_json', { mode: 'json' })
      .$type<{ kind: 'page' | 'card' | 'source'; id: string }[]>()
      .notNull()
      .default([]),
    testsJson: text('tests_json', { mode: 'json' })
      .$type<{ kind: 'page' | 'card' | 'source'; id: string }[]>()
      .notNull()
      .default([]),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('skill_graph_nodes_title_idx').on(t.subjectId, t.normalizedTitle),
    index('skill_graph_nodes_subject_idx').on(t.subjectId),
  ],
)
export type SkillGraphNodeRow = typeof skillGraphNodes.$inferSelect

/** A directed pair: `fromNodeId` is needed before `toNodeId`. Redundant edges are flagged on read, not stored. */
export const skillGraphEdges = table(
  'skill_graph_edges',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    subjectId: text('subject_id')
      .notNull()
      .references(() => skillSubjects.id, { onDelete: 'cascade' }),
    fromNodeId: text('from_node_id')
      .notNull()
      .references(() => skillGraphNodes.id, { onDelete: 'cascade' }),
    toNodeId: text('to_node_id')
      .notNull()
      .references(() => skillGraphNodes.id, { onDelete: 'cascade' }),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('skill_graph_edges_pair_idx').on(t.subjectId, t.fromNodeId, t.toNodeId),
    index('skill_graph_edges_subject_idx').on(t.subjectId),
  ],
)
export type SkillGraphEdgeRow = typeof skillGraphEdges.$inferSelect
// ==== end T713 ==================================================================================

// ==== LMS: course discussion (spec 20.9, LMS-100 to LMS-103) ==================================
/**
 * A question on a lesson (LMS-100). The rules are `packages/core/src/discussion/questions.ts`; this
 * table is what they decide. `lessonId` is required because a question is always shown with its
 * lesson, and `blockId` is the optional place inside it. `anonymous` hides the author from other
 * learners and never from the course's teachers, so the row always keeps `authorId`: the hiding is
 * a read rule (`view()`), not a missing column. A removed question keeps its row with an empty body
 * and `removedAt`, so the thread shows the line the author left and no text.
 */
export const courseQuestions = table(
  'course_questions',
  {
    id: text('id').primaryKey(),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    lessonId: integer('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    /** The block inside the lesson the question points at, when it points at one. */
    blockId: text('block_id'),
    authorId: text('author_id').notNull(),
    body: text('body').notNull(),
    anonymous: integer('anonymous', { mode: 'boolean' }).notNull().default(false),
    createdAt: integer('created_at').notNull(),
    editedAt: integer('edited_at'),
    removedAt: integer('removed_at'),
  },
  (t) => [
    index('course_questions_lesson_idx').on(t.lessonId, t.createdAt),
    index('course_questions_course_idx').on(t.courseId, t.createdAt),
    index('course_questions_author_idx').on(t.authorId),
  ],
)
export type CourseQuestionRow = typeof courseQuestions.$inferSelect

/**
 * An answer to a question (LMS-101). `teacherAnswer` is written from the author's role at the course
 * on the server and is never taken from a request, so the label cannot be claimed. Exactly one
 * answer per question is accepted: that is a partial unique index rather than a column the code
 * trusts, because two accepted answers is the state the rules say can never exist.
 */
export const courseAnswers = table(
  'course_answers',
  {
    id: text('id').primaryKey(),
    questionId: text('question_id')
      .notNull()
      .references(() => courseQuestions.id, { onDelete: 'cascade' }),
    authorId: text('author_id').notNull(),
    body: text('body').notNull(),
    teacherAnswer: integer('teacher_answer', { mode: 'boolean' }).notNull().default(false),
    accepted: integer('accepted', { mode: 'boolean' }).notNull().default(false),
    createdAt: integer('created_at').notNull(),
    editedAt: integer('edited_at'),
    removedAt: integer('removed_at'),
  },
  (t) => [
    index('course_answers_question_idx').on(t.questionId, t.createdAt),
    // One accepted answer per question: accepting another moves the mark in the same transaction.
    uniqueIndex('course_answers_one_accepted_uq')
      .on(t.questionId)
      .where(sql`"accepted" = 1`),
  ],
)
export type CourseAnswerRow = typeof courseAnswers.$inferSelect

/**
 * One removal (LMS-103). It carries the actor, the item, the reason and the time and no content at
 * all: a record that kept the body would leak what it was written to put away. One row per item,
 * because a second removal of the same item is the same decision.
 */
export const discussionRemovals = table(
  'discussion_removals',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id').notNull(),
    itemKind: text('item_kind').$type<'question' | 'answer'>().notNull(),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    reason: text('reason')
      .$type<'off-topic' | 'harassment' | 'quiz-answers' | 'personal-data' | 'other'>()
      .notNull(),
    actorId: text('actor_id').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('discussion_removals_item_uq').on(t.itemId, t.itemKind),
    index('discussion_removals_course_idx').on(t.courseId, t.createdAt),
  ],
)
export type DiscussionRemovalRow = typeof discussionRemovals.$inferSelect

/** One appeal against one removal (LMS-103 rule 4): the author asks the publisher once, in 14 days. */
export const discussionAppeals = table(
  'discussion_appeals',
  {
    id: text('id').primaryKey(),
    removalId: text('removal_id')
      .notNull()
      .references(() => discussionRemovals.id, { onDelete: 'cascade' }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    appellantId: text('appellant_id').notNull(),
    askedAt: integer('asked_at').notNull(),
    state: text('state').$type<'asked' | 'answered'>().notNull().default('asked'),
    decidedAt: integer('decided_at'),
    decidedBy: text('decided_by'),
  },
  (t) => [
    // One appeal per removal, enforced rather than counted: the rule is "once", not "once so far".
    uniqueIndex('discussion_appeals_removal_uq').on(t.removalId),
    index('discussion_appeals_course_idx').on(t.courseId, t.askedAt),
  ],
)
export type DiscussionAppealRow = typeof discussionAppeals.$inferSelect

/**
 * A learner's report of an item (LMS-103 rule 8). It goes to the course's teachers, so the row
 * carries the course and the reporter and nothing about the app's moderators. One reporter may
 * report an item once; a second report of the same item by the same person adds nothing.
 */
export const discussionReports = table(
  'discussion_reports',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id').notNull(),
    itemKind: text('item_kind').$type<'question' | 'answer'>().notNull(),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    reporterId: text('reporter_id').notNull(),
    /** The reason code, when the reporter picked one; null means "no reason given". */
    reason: text('reason').$type<
      'off-topic' | 'harassment' | 'quiz-answers' | 'personal-data' | 'other'
    >(),
    createdAt: integer('created_at').notNull(),
    resolvedAt: integer('resolved_at'),
    resolvedBy: text('resolved_by'),
  },
  (t) => [
    uniqueIndex('discussion_reports_reporter_uq').on(t.itemId, t.itemKind, t.reporterId),
    index('discussion_reports_course_idx').on(t.courseId, t.resolvedAt),
  ],
)
export type DiscussionReportRow = typeof discussionReports.$inferSelect
// ==== end LMS =================================================================================
