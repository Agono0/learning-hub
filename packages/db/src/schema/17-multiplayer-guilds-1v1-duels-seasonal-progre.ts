/** Split from schema.ts — // ─── Multiplayer Guilds, 1v1 Duels & Seasonal Progression (M14) ───────────── */

import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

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
    // One guild per person: the rule every join path keeps by moving the row, now also kept here
    // (migration 729). Exact alias, because that is how every repo compares it.
    uniqueIndex('guild_members_alias_unique').on(t.alias),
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
