import type { Migration } from './runner'

/**
 * The audit log gains a chain key: (scope, scope_key), with `workspace_id` nullable.
 *
 * Why: the log's chain is per workspace because every writer had a workspace. Two writes that the
 * log has to hold do not: a certificate revocation is the learner's record, and a pass-mark change
 * is the course's. Keying them by workspace would mean inventing a workspace for a record that has
 * none, so the chain key becomes explicit instead: `scope` says what kind of key it is
 * ('workspace', 'principal' or 'content') and `scope_key` holds it. A workspace row keeps its
 * workspace id in both columns, so every existing chain is unchanged: the same rows, in the same
 * order, hashing the same fields.
 *
 * `workspace_id` has to become nullable for a row that is not about a workspace. SQLite cannot
 * relax a NOT NULL, so this rebuilds the table: rename, create with the new shape, copy every row
 * with its id and hash intact, drop, rename back, recreate the indexes and the two append-only
 * triggers. The copy is by column name and refuses if the live table has a column this migration
 * does not know about, so an unlisted column is an error rather than a silent loss.
 *
 * The cost, stated: one table rebuild, two indexes rebuilt on the chain key instead of the
 * workspace id, and every reader that filtered by workspace_id now has to name a chain key.
 * Number 767, not 766: `docs/migrations/reserved.md` allocates 766 to the content expand (#2421), and
 * main's highest landed migration is 765, so this chain takes the next free number above it.
 */
const COLUMNS = [
  'id',
  'workspace_id',
  'scope',
  'scope_key',
  'actor',
  'action',
  'target',
  'old_value',
  'new_value',
  'at',
  'actor_type',
  'actor_token_id',
  'on_behalf_of',
  'surface',
  'surface_detail',
  'target_title',
  'capability_id',
  'prev_hash',
  'client_meta_json',
] as const

/** The columns the table had before this migration, all of which carry over unchanged. */
const BEFORE = COLUMNS.filter((c) => c !== 'scope' && c !== 'scope_key')

export const auditChainScopeMigration: Migration = {
  id: 767,
  name: 'audit-chain-scope',
  up(ctx) {
    if (!ctx.hasTable('workspace_audit_log')) return
    const live = (ctx.raw.pragma('table_info("workspace_audit_log")') as { name: string }[]).map(
      (c) => c.name,
    )
    // A database created from schema.ts already has the new shape; only an upgraded one is rebuilt.
    if (live.includes('scope') && live.includes('scope_key')) return
    const unknown = live.filter((c) => !(COLUMNS as readonly string[]).includes(c))
    if (unknown.length > 0) {
      throw new Error(
        `workspace_audit_log has column(s) this migration does not carry: ${unknown.join(', ')}`,
      )
    }

    ctx.raw.exec(`DROP TRIGGER IF EXISTS "workspace_audit_log_no_update";`)
    ctx.raw.exec(`DROP TRIGGER IF EXISTS "workspace_audit_log_no_young_delete";`)
    ctx.raw.exec(`ALTER TABLE "workspace_audit_log" RENAME TO "workspace_audit_log_old";`)

    ctx.raw.exec(`CREATE TABLE "workspace_audit_log" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT,
      "scope" TEXT NOT NULL DEFAULT 'workspace',
      "scope_key" TEXT NOT NULL DEFAULT '',
      "actor" TEXT NOT NULL,
      "action" TEXT NOT NULL,
      "target" TEXT NOT NULL,
      "old_value" TEXT,
      "new_value" TEXT,
      "at" TEXT NOT NULL,
      "actor_type" TEXT NOT NULL DEFAULT 'principal',
      "actor_token_id" TEXT,
      "on_behalf_of" TEXT,
      "surface" TEXT NOT NULL DEFAULT 'web',
      "surface_detail" TEXT,
      "target_title" TEXT,
      "capability_id" TEXT,
      "prev_hash" TEXT,
      "client_meta_json" TEXT
    );`)

    // Every existing row is a workspace row, and its chain key is the workspace it was written for.
    const carried = BEFORE.filter((c) => live.includes(c))
    ctx.raw
      .exec(`INSERT INTO "workspace_audit_log" (${carried.map((c) => `"${c}"`).join(', ')}, "scope", "scope_key")
      SELECT ${carried.map((c) => `"${c}"`).join(', ')}, 'workspace', "workspace_id"
      FROM "workspace_audit_log_old";`)
    ctx.raw.exec(`DROP TABLE "workspace_audit_log_old";`)

    ctx.createIndex('workspace_audit_log_chain_at_idx', 'workspace_audit_log', [
      'scope',
      'scope_key',
      'at',
    ])
    ctx.createIndex('workspace_audit_log_chain_action_idx', 'workspace_audit_log', [
      'scope',
      'scope_key',
      'action',
      'at',
    ])

    ctx.raw.exec(`CREATE TRIGGER IF NOT EXISTS "workspace_audit_log_no_update"
      BEFORE UPDATE ON "workspace_audit_log"
      BEGIN
        SELECT RAISE(ABORT, 'workspace_audit_log is append-only');
      END;`)
    ctx.raw.exec(`CREATE TRIGGER IF NOT EXISTS "workspace_audit_log_no_young_delete"
      BEFORE DELETE ON "workspace_audit_log"
      WHEN OLD."at" > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days')
      BEGIN
        SELECT RAISE(ABORT, 'workspace_audit_log events younger than the minimum retention cannot be deleted');
      END;`)
  },
}
