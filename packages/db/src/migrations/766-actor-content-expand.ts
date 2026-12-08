import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'

/**
 * Tenancy expand step for the tables that are a person's own rows rather than the content family's
 * (#2421, MIG-002). Migration 754 put a nullable `workspace_id` on the thirteen tables of
 * `schema/01-content.ts`; these seven were left out of it, and every one of them is reached by a
 * route that passes an id and gets whatever row that id names.
 *
 * Nullable, and nothing reads it yet, because this is step 1 again. The backfill is 754's rule
 * exactly: when the install has exactly one workspace, each row in it is that workspace's, so every
 * NULL becomes its id; with no workspace row, and with several, the column stays NULL. NULL means
 * "the install's own content", which is what those rows were before this migration.
 *
 * `actor_id` is on the two focus tables only, and it is never backfilled: nothing on those rows says
 * who they belong to, and inventing an actor would be worse than an honest NULL. They follow
 * `focus_sessions`, which carries both columns for the same reason.
 */
export const ACTOR_CONTENT_TABLES = [
  'goals',
  'habits',
  'quotes',
  'ideas',
  'palaces',
  'focus_allowlists',
  'focus_blocklist',
] as const

/** The two that also take an `actor_id`: focus configuration follows `focus_sessions`. */
export const ACTOR_SCOPED_TABLES = ['focus_allowlists', 'focus_blocklist'] as const

/**
 * The two focus tables carry a unique index today that spans the whole install: `focus_allowlists` on
 * `name`, `focus_blocklist` on `(pattern, scope)`. Once the scope columns exist, a single unique index
 * over them stops enforcing anything for the rows that carry NULL, because SQLite and Postgres both
 * treat every NULL as distinct - the install-level list could then be duplicated freely. So each one
 * becomes a pair of partial indexes: one for the install's own rows, where the scope is NULL, and one
 * for a workspace's rows. The install-level half is what keeps the constraint the old index had.
 */
export const FOCUS_INDEXES = [
  {
    table: 'focus_allowlists',
    drop: 'focus_allowlist_name_idx',
    name: 'focus_allowlist_name_install_uq',
    needs: ['name'] as const,
    columns: '"name"',
    where: '"workspace_id" IS NULL',
  },
  {
    table: 'focus_allowlists',
    drop: 'focus_allowlist_name_idx',
    name: 'focus_allowlist_name_scope_uq',
    needs: ['name'] as const,
    columns: '"workspace_id", "name"',
    where: '"workspace_id" IS NOT NULL',
  },
  {
    table: 'focus_blocklist',
    drop: 'focus_blocklist_pattern_uq',
    name: 'focus_blocklist_pattern_install_uq',
    needs: ['pattern', 'scope'] as const,
    columns: '"pattern", "scope"',
    where: '"workspace_id" IS NULL',
  },
  {
    table: 'focus_blocklist',
    drop: 'focus_blocklist_pattern_uq',
    name: 'focus_blocklist_pattern_scope_uq',
    needs: ['pattern', 'scope'] as const,
    columns: '"workspace_id", "pattern", "scope"',
    where: '"workspace_id" IS NOT NULL',
  },
] as const

const MIGRATION = 'actor-content-expand'

/** The workspace the copy stamped rows with, per context. `null` means the copy ran nothing. */
const copiedInto = new WeakMap<MigrationContext, string | null>()

export const actorContentExpandMigration: Migration = {
  id: 766,
  name: MIGRATION,
  up(ctx) {
    copiedInto.set(ctx, null)
    for (const table of ACTOR_CONTENT_TABLES) ctx.addColumn(table, 'workspace_id', 'TEXT')
    for (const table of ACTOR_SCOPED_TABLES) ctx.addColumn(table, 'actor_id', 'TEXT')
    for (const index of FOCUS_INDEXES) {
      if (!ctx.hasTable(index.table)) continue
      // A table built before the column existed cannot carry the index that keys on it.
      if (!index.needs.every((column) => ctx.hasColumn(index.table, column))) continue
      ctx.raw.prepare(`DROP INDEX IF EXISTS "${index.drop}"`).run()
      ctx.raw
        .prepare(
          `CREATE UNIQUE INDEX IF NOT EXISTS "${index.name}" ON "${index.table}" (${index.columns}) WHERE ${index.where}`,
        )
        .run()
    }
    if (!ctx.hasTable('workspaces')) return
    const workspaces = ctx.raw.prepare('SELECT id FROM workspaces').all() as { id: string }[]
    if (workspaces.length !== 1) return
    const workspaceId = workspaces[0]!.id
    for (const table of ACTOR_CONTENT_TABLES) {
      if (!ctx.hasTable(table)) continue
      ctx.raw
        .prepare(`UPDATE "${table}" SET workspace_id = ? WHERE workspace_id IS NULL`)
        .run(workspaceId)
    }
    copiedInto.set(ctx, workspaceId)
  },
  /** Same check as 754: when the copy stamped rows, every row in the seven must hold that id. */
  verify(ctx): BackfillRun {
    if (!copiedInto.has(ctx)) throw new Error('766: missing pre-copy capture')
    const workspaceId = copiedInto.get(ctx) ?? null
    copiedInto.delete(ctx)
    let compared = 0
    let mismatched = 0
    const sampleIds: string[] = []
    if (workspaceId !== null) {
      for (const table of ACTOR_CONTENT_TABLES) {
        if (!ctx.hasTable(table)) continue
        const total = ctx.raw.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get() as {
          n?: number
        }
        compared += Number(total?.n ?? 0)
        const bad = ctx.raw
          .prepare(`SELECT rowid AS id FROM "${table}" WHERE workspace_id IS NOT ?`)
          .all(workspaceId) as { id: unknown }[]
        mismatched += bad.length
        for (const row of bad.slice(0, Math.max(0, 5 - sampleIds.length))) {
          sampleIds.push(`${table}/${String(row.id)}`)
        }
      }
    }
    const ranAt = new Date().toISOString()
    const batches = compared === 0 ? [] : [compared]
    return {
      result: verifyBackfill({
        migration: MIGRATION,
        compared,
        mismatched,
        sampleIds,
        batches,
        onCopy: false,
        ranAt,
      }),
      scanned: compared,
      truncated: false,
      complete: true,
      onCopy: false,
      batches,
      ranAt,
    }
  },
}
