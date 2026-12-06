/** Split from schema.ts — // ─── Owner identity and pairing (migration 187, lane L5) ───────────────────── */

import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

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
