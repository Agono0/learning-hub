import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'

/**
 * 761, the feature-flag store's workspace dimension (#6956).
 *
 * Owner ruling: `feature_flags` gets a workspace dimension with `workspace_id` NOT NULL. A switch
 * that genuinely has to apply install-wide is config, not a flag, and the table does not grow an
 * arm to hold one.
 *
 * The key becomes `(workspace_id, name)`, and SQLite cannot alter a primary key, so the table is
 * rebuilt - create, copy, drop, rename - inside the runner's transaction. There is no index on this
 * table beyond the implicit key: 535 created none and this step adds none. That is stated rather
 * than assumed because a rebuild silently drops an index nobody re-adds, so the shape is asserted
 * in `tests/feature-flags-workspace-migration.test.ts` instead of trusted.
 *
 * Backfill, because a required column leaves no NULL state:
 * - exactly one workspace row -> that id for every flag;
 * - no workspace row at all (a single-device install holds none) -> `'local'`, the bucket the plan
 *   usage, plan lifecycle and ambient-scene tables already use, which is the id a single-device
 *   install reads;
 * - more than one workspace and no flag rows -> `'local'` on an empty table, where the stamp
 *   decides nothing;
 * - more than one workspace **with** flag rows -> this step refuses before it touches the table, and
 *   names the rows. #6956 proposed stamping `'local'` there to keep the upgrade moving, and the
 *   orchestrator asked for the opposite before landing: on an install with real workspaces no read
 *   asks for `'local'`, so that stamp would move every existing flag out of every workspace's reach
 *   without saying so, and a migration that quietly turns flags off is worse than one that stops
 *   and asks which workspace the rows belong to. The refusal happens before any DDL, so a failed
 *   run leaves the old table and its rows exactly as they were.
 *
 * `'local'` is the single-device install's own bucket and not an install-wide escape hatch: no read
 * path special-cases it to mean every workspace, and the store in `repos/feature-flags.ts` says so
 * at the point where a caller might be tempted to try.
 */
export const INSTALL_FLAG_WORKSPACE = 'local'

const MIGRATION = 'feature-flags-workspace'

/** The columns 535 built, in the order `schema/57-offline-exam-packs...` declares them. */
const FLAG_COLUMNS = [
  'name',
  'gates',
  'owner_id',
  'created_at',
  'surfaces',
  'rollout_percent',
] as const

/** The table this step produces, in both the create-fresh and the rebuild path. */
const FLAG_TABLE_DDL = `(
  "name" TEXT NOT NULL,
  "workspace_id" TEXT NOT NULL,
  "gates" TEXT NOT NULL DEFAULT '',
  "owner_id" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  "surfaces" TEXT NOT NULL DEFAULT '',
  "rollout_percent" INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY ("workspace_id", "name")
)`

/**
 * The workspace the copy stamped rows with, so `verify()` compares against the id the copy actually
 * used rather than re-reading a table another step could have changed. `null` means the copy ran
 * nothing, which is a real answer here (the table already carried the column) and not a missing
 * capture.
 */
const copiedInto = new WeakMap<MigrationContext, string | null>()

function resolveWorkspace(ctx: MigrationContext): string {
  if (!ctx.hasTable('workspaces')) return INSTALL_FLAG_WORKSPACE
  const workspaces = ctx.raw.prepare('SELECT id FROM workspaces').all() as { id: string }[]
  if (workspaces.length === 1) return workspaces[0]!.id
  if (workspaces.length === 0) return INSTALL_FLAG_WORKSPACE
  // Several workspaces. An empty table has nothing to attribute, so the rebuild goes ahead; a table
  // with rows is the case this step will not guess at.
  if (!ctx.hasTable('feature_flags')) return INSTALL_FLAG_WORKSPACE
  const total = ctx.raw.prepare('SELECT COUNT(*) AS n FROM "feature_flags"').get() as { n?: number }
  const count = Number(total?.n ?? 0)
  if (count === 0) return INSTALL_FLAG_WORKSPACE
  const sample = ctx.raw
    .prepare('SELECT name FROM "feature_flags" ORDER BY name LIMIT 5')
    .all() as { name: string }[]
  throw new Error(
    `761: ${count} feature flag row(s) cannot be attributed to a workspace on an install with ` +
      `${workspaces.length} workspaces, and stamping them all 'local' would move them out of every ` +
      `workspace's reach. Sample names: ${sample.map((row) => row.name).join(', ')}`,
  )
}

export const featureFlagsWorkspaceMigration: Migration = {
  id: 761,
  name: MIGRATION,
  up(ctx) {
    copiedInto.set(ctx, null)
    const workspaceId = resolveWorkspace(ctx)

    // A database that never ran 535 gets the final shape directly, so the two paths cannot drift.
    if (!ctx.hasTable('feature_flags')) {
      ctx.raw.exec(`CREATE TABLE "feature_flags" ${FLAG_TABLE_DDL};`)
      copiedInto.set(ctx, workspaceId)
      return
    }

    // Idempotent: a database that already has the column has already been rebuilt.
    if (ctx.hasColumn('feature_flags', 'workspace_id')) return

    const columns = FLAG_COLUMNS.join(', ')
    ctx.raw.exec(`CREATE TABLE "feature_flags_new" ${FLAG_TABLE_DDL};`)
    ctx.raw
      .prepare(
        `INSERT INTO "feature_flags_new" (${columns}, "workspace_id")
         SELECT ${columns}, ? FROM "feature_flags"`,
      )
      .run(workspaceId)
    ctx.raw.exec('DROP TABLE "feature_flags";')
    ctx.raw.exec('ALTER TABLE "feature_flags_new" RENAME TO "feature_flags";')
    copiedInto.set(ctx, workspaceId)
  },
  /**
   * REL-1005: when the copy stamped rows, every row must hold the workspace it used, checked with
   * `IS NOT` so a row that somehow escaped the stamp is a mismatch rather than an unknown. When the
   * copy ran nothing there is nothing to compare, and the run says so with zero rows rather than
   * claiming a check it did not make.
   */
  verify(ctx): BackfillRun {
    if (!copiedInto.has(ctx)) throw new Error('761: missing pre-copy capture')
    const workspaceId = copiedInto.get(ctx) ?? null
    copiedInto.delete(ctx)
    let compared = 0
    let mismatched = 0
    const sampleIds: string[] = []
    if (workspaceId !== null && ctx.hasTable('feature_flags')) {
      const total = ctx.raw.prepare('SELECT COUNT(*) AS n FROM "feature_flags"').get() as {
        n?: number
      }
      compared = Number(total?.n ?? 0)
      const bad = ctx.raw
        .prepare('SELECT name FROM "feature_flags" WHERE workspace_id IS NOT ?')
        .all(workspaceId) as { name: string }[]
      mismatched = bad.length
      for (const row of bad.slice(0, 5)) sampleIds.push(`feature_flags/${row.name}`)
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
