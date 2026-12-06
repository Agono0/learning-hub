/** Split from schema.ts — // ─── 3D Low-Poly World & Verified Study Coin Economy (M16) ──────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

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
