/** Split from schema.ts — // ─── Group invites, join requests and the waiting list (lane L9, migration 113) ─ */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { guilds } from './17-multiplayer-guilds-1v1-duels-seasonal-progre'
import type { SyncMode } from '@learning-hub/core/local-sync/settings'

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
export const syncMergeReports = table(
  'sync_merge_reports',
  {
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
     * The code beside that message (migration 758, #6445 class 2): a stable key a translated
     * sentence is built from, while `error` keeps the driver's or validator's own text for
     * support. NULL on rows written before 758, which fall back to a generic sentence and keep
     * their text.
     */
    errorCode: text('error_code'),
    /**
     * Per-table breakdown of the merge (migration 217, HIS-049): inserted, updated, tombstoned
     * and conflict counts plus duration per table. JSON, counts only. NULL on rows from before
     * 217 and on refused merges.
     */
    details: text('details'),
  },
  (t) => [index('sync_merge_reports_at_idx').on(t.at)],
)
export type SyncMergeReportRow = typeof syncMergeReports.$inferSelect

/**
 * One row per last-write-wins decision where two devices held different content for the same
 * record. Metadata only: the table, which side won, the differing column names (never values) and
 * both timestamps. Device-local (sync.ts SKIP_TABLES). Pruned to the newest 500.
 */
export const syncMergeConflicts = table(
  'sync_merge_conflicts',
  {
    id: text('id').primaryKey(),
    reportId: text('report_id'),
    at: integer('at').notNull(),
    tableName: text('table_name').notNull(),
    winner: text('winner').notNull(),
    columns: text('columns', { mode: 'json' }).$type<string[]>().notNull(),
    incomingAt: text('incoming_at').notNull(),
    localAt: text('local_at').notNull(),
  },
  (t) => [index('sync_merge_conflicts_at_idx').on(t.at)],
)
export type SyncMergeConflictRow = typeof syncMergeConflicts.$inferSelect

/**
 * One row per deletion the user may want back (spec 12-history-sync HIS-073). Type, title, time
 * and the trash entry when one exists; never content. Rows rotate out after 30 days to match
 * trash retention, so a row always points at something still restorable. Device-local (the sync
 * skip list is extended by the integrator).
 */
export const deletionLog = table(
  'deletion_log',
  {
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
  },
  (t) => [index('deletion_log_deleted_at_idx').on(t.deletedAt)],
)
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
