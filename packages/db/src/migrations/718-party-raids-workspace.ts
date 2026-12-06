import type { Migration } from './runner'

/**
 * 718, the workspace a party raid belongs to.
 *
 * `party_raids` had no owner or workspace column, so a raid read by id could not be tied to anyone and
 * any workspace member who knew or guessed an id could read another workspace's raid and its result.
 * One text column, defaulted to the install's own workspace ('local', the value 716 uses), so every row
 * written before this migration keeps the scope it has today. The number is provisional: the merger
 * reassigns it from the single counter.
 *
 * Additive and idempotent. A database built from `schema.ts` already has the column, and a database
 * with no `party_raids` table is left alone (`addColumn` checks both).
 */
export const partyRaidsWorkspaceMigration: Migration = {
  id: 718,
  name: 'party-raids-workspace',
  up(ctx) {
    ctx.addColumn('party_raids', 'workspace_id', "TEXT NOT NULL DEFAULT 'local'")
  },
}
