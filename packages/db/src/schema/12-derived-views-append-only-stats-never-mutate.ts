/** Split from schema.ts — // ─── Derived views (append-only stats — never mutate) ────────────────────── */

import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { cards } from './01-content'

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
    /**
     * The seat that drew it (#6794). The bytes are keyed by card, so without this the newest row is
     * whoever drew last and one seat's handwriting answers another seat's read. Null on the rows
     * written before anyone was attributable, which are the install's own - the same meaning the
     * column has on `revlog`.
     */
    actorId: text('actor_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('card_attempt_images_card_id_idx').on(t.cardId),
    // One seat's own attempts for a card, newest first.
    index('card_attempt_images_card_actor_idx').on(t.cardId, t.actorId),
  ],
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
