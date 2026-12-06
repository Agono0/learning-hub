import type { Migration } from './runner'

/**
 * 727, the key that makes an XP award idempotent.
 *
 * `xp_events` is append-only (AGENTS.md rule 8) and had no way to say "this award is the same
 * award as that one", so a producer that can be replayed appended a second row and inflated the
 * total a learner sees. One nullable text column carries the producer's own key, and a PARTIAL
 * unique index on (source, dedupe_key) turns a repeat of the same key into a no-op.
 *
 * Partial on purpose: only awards that pass a key are covered. The dynamic sources (boss bounties,
 * per-row quest rewards, review composites) keep appending exactly as before, and two different
 * reviews on one day are still two rows. Rows written before this migration carry no key and are
 * left alone: the guard starts here and rewrites no history.
 *
 * Additive and idempotent. A database built from `schema.ts` already has the column and the index,
 * and a database with no `xp_events` table is left untouched.
 */
export const xpDedupeMigration: Migration = {
  id: 727,
  name: 'xp-dedupe',
  up(ctx) {
    if (!ctx.hasTable('xp_events')) return
    ctx.addColumn('xp_events', 'dedupe_key', 'TEXT')
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "xp_events_dedupe_idx" ON "xp_events" ("source", "dedupe_key") WHERE "dedupe_key" IS NOT NULL;`,
    )
  },
}
