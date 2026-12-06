/** Split from schema.ts — // ─── Sessions (spec 11.31, migration 088) ─────────────────────────────────── */

import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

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
