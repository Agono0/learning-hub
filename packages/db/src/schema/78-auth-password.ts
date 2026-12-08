/** The account password a step-up proof is verified against (migration 818, #8506). */

import { sqliteTable as table, text } from 'drizzle-orm/sqlite-core'

/**
 * One row per actor. `params` records the scrypt cost the hash was made with, so a cost change can
 * verify old rows and re-hash on the next success rather than refusing them. Device-local
 * (sync.ts SKIP_TABLES): a credential belongs to the device it was set on and must never be merged
 * from another one.
 */
export const authPasswords = table('auth_passwords', {
  actorId: text('actor_id').primaryKey(),
  /** Base64, 16 random bytes, one per row. */
  salt: text('salt').notNull(),
  /** Base64 scrypt output at the cost `params` names. */
  hash: text('hash').notNull(),
  /** `scrypt$N$r$p$keylen`. */
  params: text('params').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})
export type AuthPasswordRow = typeof authPasswords.$inferSelect
