/** Split from schema.ts — // ─── Content ──────────────────────────────────────────────────────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { tags } from './54-capture-inbox-rules-l6-spec-17-25-rls-001-00'
import type {
  CardContent,
  CardFormat,
  Confidence,
  NoteLinkType,
  PARStatus,
} from '@learning-hub/core/types'

// ─── Content ────────────────────────────────────────────────────────────────
//
// Tenancy (#2421, MIG-002 expand step). Every table in this family owns its rows per workspace, so
// each carries a nullable `workspace_id` from this change onward. It is nullable on purpose: the
// content of a single-device install belongs to the install itself and has no workspace row to point
// at, and the contract step (not-null, indexed, written by every repo) cannot land until the repo
// layer takes a required scope argument. The family's decision is recorded in `./tenancy.ts`, and
// `packages/db/tests/tenancy-decisions.test.ts` fails if a table in a landed family has none.

export const notes = table(
  'notes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** MIG-002 expand (#2421): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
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
    /** MIG-002 expand (#2421): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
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
    /** MIG-002 expand (#2421): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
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
    /** MIG-002 expand (#2421): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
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
  (t) => [uniqueIndex('decks_workspace_name_idx').on(t.workspaceId, t.name)],
)

/**
 * A saved custom selection (spec 10.111 FDK-001): the builder's own query parameters under a name.
 * Membership is recomputed at every open; nothing here holds a card list.
 */
export const savedSelections = table(
  'saved_selections',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** MIG-002 expand (#2421): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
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
export const deckSettingsUndos = table(
  'deck_settings_undos',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** MIG-002 expand (#2421): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    deckId: integer('deck_id')
      .notNull()
      .references(() => decks.id, { onDelete: 'cascade' }),
    previous: text('previous', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    presetIdBefore: integer('preset_id_before'),
    createdAt: text('created_at').notNull(),
  },
  // The undo read filters by deck and wants the newest row (#3159 row 11).
  (t) => [index('deck_settings_undos_deck_idx').on(t.deckId, t.createdAt)],
)

export const deckPresets = table(
  'deck_presets',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** MIG-002 expand (#2421): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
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
  },
  (t) => [uniqueIndex('deck_presets_preset_key_idx').on(t.presetKey)],
)

/**
 * What a card used to say (spec 10.106 CVH-001): the content an edit replaced, its format, who
 * changed it and why. Never scheduling state; deletes with the card.
 */
export const cardContentVersions = table(
  'card_content_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** MIG-002 expand (#2421): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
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
    /** MIG-002 expand (#2421): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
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

/**
 * One seat's schedule for one card (#6794).
 *
 * `cards` holds ten scheduling columns, and they are the install's own schedule: on a single-seat
 * install they are that person's history, and on a multi-seat one they are a blend of everyone's
 * reviews. This table is the row that makes a queue per seat - the seat that graded a card has a row
 * here, and a read for that seat uses it instead of the card's columns.
 *
 * Keyed `(card_id, learner_id)` and with no workspace column: a card belongs to one deck in one
 * workspace, so the pair is already unambiguous, and a workspace column would let one card hold two
 * rows for one person. A person's memory of a card does not reset when they switch workspace.
 *
 * Expand only, and no backfill. A card's own columns stay the install's own schedule and keep their
 * present meaning, and a seat with no row here reads them. The exception is decided by the writer and
 * not here: on an install with exactly one seat that seat's first row is seeded from the card,
 * because there the card's state *is* their own history, while on an install with more than one seat
 * the row starts new, because the blend is nobody's memory.
 */
export const cardLearnerState = table(
  'card_learner_state',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardId: integer('card_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    /** The seat this schedule belongs to: `principal.actorId`, the id `revlog.actor_id` records. */
    learnerId: text('learner_id').notNull(),
    // ── FSRS-6 memory state: the same ten columns `cards` carries ──
    due: text('due').notNull(),
    stability: real('stability').notNull().default(0),
    difficulty: real('difficulty').notNull().default(0),
    elapsedDays: integer('elapsed_days').notNull().default(0),
    scheduledDays: integer('scheduled_days').notNull().default(0),
    reps: integer('reps').notNull().default(0),
    lapses: integer('lapses').notNull().default(0),
    state: integer('state').notNull().default(0), // 0 New 1 Learning 2 Review 3 Relearning
    lastReview: text('last_review'),
    learningStep: integer('learning_step').notNull().default(0),
    /**
     * Sibling bury, per learner (#6794). Burying is about what one person saw in one sitting, so a
     * member's bury must not hide the card from another seat - the same false claim as handing them
     * someone else's memory state. `cards.bury_until` keeps its present meaning for every reader
     * that has not been converted.
     */
    buryUntil: text('bury_until'),
  },
  (t) => [
    uniqueIndex('card_learner_state_uq').on(t.cardId, t.learnerId),
    index('card_learner_due_idx').on(t.learnerId, t.due),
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
  /** MIG-002 expand (#2421): the workspace that owns this row; null until the contract step. */
  workspaceId: text('workspace_id'),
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
    /** MIG-002 expand (#2421): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    /**
     * The seat that graded (#6794): the actor whose review this was, owner or member. Null on rows
     * written before the column existed (migration 774), which are not attributable to anyone. The
     * card still holds the schedule, so this says who reviewed, not whose queue moved.
     */
    actorId: text('actor_id'),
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
  (t) => [
    index('revlog_card_idx').on(t.cardId),
    index('revlog_time_idx').on(t.reviewedAt),
    // One seat's own history, newest first.
    index('revlog_actor_idx').on(t.actorId, t.reviewedAt),
  ],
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
    /** MIG-002 expand (#2421): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    /** The seat that undid the review (#6794); null when the workspace's owner undid it. */
    actorId: text('actor_id'),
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
  /** MIG-002 expand (#2421): the workspace that owns this row; null until the contract step. */
  workspaceId: text('workspace_id'),
  filename: text('filename').notNull(),
  mime: text('mime').notNull(),
  data: text('data'), // base64-encoded image bytes (uploads persisted in the DB)
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})
