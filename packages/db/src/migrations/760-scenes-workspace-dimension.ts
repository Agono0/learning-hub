import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'

/**
 * 760, the ambient scene family's workspace dimension (#6955).
 *
 * A saved scene belongs to a workspace. It did not: `045-scenes.ts` created the table install-wide, and
 * the owner has ruled that install-wide was not intended. `scenes.workspace_id` is NOT NULL, the same
 * shape `feature_flags` takes in 761: a scene with no owner is a scene that can be shown to the wrong
 * account, so there is no nullable step for this table.
 *
 * Resolution, and the rule the ruling turns on. A legacy scene row is stamped with:
 * - the id of the install's one workspace, when there is exactly one;
 * - `'local'`, the install's own workspace id, when the install has no `workspaces` row at all. That is
 *   not a guess: `'local'` is the id the repo layer already uses for a single-device install
 *   (`EXAM_WORKSPACE_DEFAULT`, `workspaceId ?? 'local'`, `PRE_AUTH_ACTOR_ID`), and 042/043 already stamp
 *   it on their own new columns. It attributes nothing to another account.
 * - **nothing, ever**, when several workspaces exist and a legacy scene cannot be attributed: the
 *   migration throws with the count and a sample of ids, before anything is rebuilt, because there the
 *   alternatives really are other accounts.
 *
 * No `scenes`, `scene_slots` or `scene_prefs` declaration carries a foreign key to `workspaces`, so
 * `'local'` needs no seeded parent row - it is the plain string it already is everywhere else in the
 * tree.
 *
 * The NOT NULL cannot be added with `ALTER TABLE ... ADD COLUMN`, and a DEFAULT is not available here:
 * a default is exactly the silent pick the ruling forbids. So the table is rebuilt - create, copy, drop,
 * rename - inside the runner's transaction, and the two indexes 045 and 303 created are recreated after
 * the rename, because a rebuild silently drops an index nobody re-adds.
 *
 * `scene_slots` and `scene_prefs` get a nullable column in this step, deliberately: their rows exist
 * before any scene is chosen, so NOT NULL there would abort on rows that have no scene at all. Scoping
 * them fully belongs to the repo sweep, which is #6955's second half.
 */
export const SCENE_TENANCY_TABLES = ['scenes', 'scene_slots', 'scene_prefs'] as const

/** The install's own workspace id - the value the repo layer already uses for a single-device install. */
export const INSTALL_WORKSPACE_ID = 'local'

const MIGRATION = 'scenes-workspace-dimension'

/** The workspace the copy stamped rows with, so `verify()` compares against the id it actually used. */
const copiedInto = new WeakMap<MigrationContext, string | null>()

/** The columns `scenes` carries today, in the order 045 and 303 built them. */
const SCENES_COLUMNS = [
  'id',
  'name',
  'document',
  'built_in',
  'created_at',
  'updated_at',
  'deleted_at',
  'sort_order',
  'last_used_at',
] as const

function resolveWorkspace(ctx: MigrationContext): string {
  if (!ctx.hasTable('workspaces')) return INSTALL_WORKSPACE_ID
  const workspaces = ctx.raw.prepare('SELECT id FROM workspaces').all() as { id: string }[]
  if (workspaces.length === 1) return workspaces[0]!.id
  if (workspaces.length === 0) return INSTALL_WORKSPACE_ID
  // Several workspaces: a legacy scene cannot be attributed, and picking one would put one account's
  // scenes in another's. Refuse before anything is rebuilt, so a failed deploy leaves the table intact.
  if (!ctx.hasTable('scenes')) return INSTALL_WORKSPACE_ID
  const total = ctx.raw.prepare('SELECT COUNT(*) AS n FROM "scenes"').get() as { n?: number }
  const count = Number(total?.n ?? 0)
  if (count === 0) return INSTALL_WORKSPACE_ID
  const sample = ctx.raw.prepare('SELECT id FROM "scenes" ORDER BY id LIMIT 5').all() as {
    id: string
  }[]
  throw new Error(
    `760: ${count} scene row(s) cannot be attributed to a workspace on an install with ` +
      `${workspaces.length} workspaces, and this migration will not pick one. Sample ids: ` +
      sample.map((row) => row.id).join(', '),
  )
}

export const scenesWorkspaceDimensionMigration: Migration = {
  id: 760,
  name: MIGRATION,
  up(ctx) {
    const workspaceId = resolveWorkspace(ctx)
    copiedInto.set(ctx, workspaceId)

    // 1. scenes: rebuild with NOT NULL, stamping every row with the resolved workspace.
    if (ctx.hasTable('scenes') && !ctx.hasColumn('scenes', 'workspace_id')) {
      const columns = SCENES_COLUMNS.join(', ')
      ctx.raw.exec(`CREATE TABLE "scenes_new" (
        "id" TEXT PRIMARY KEY,
        "name" TEXT NOT NULL,
        "document" TEXT NOT NULL,
        "built_in" INTEGER NOT NULL DEFAULT 0,
        "created_at" TEXT NOT NULL,
        "updated_at" TEXT NOT NULL,
        "deleted_at" TEXT,
        "sort_order" INTEGER NOT NULL DEFAULT 0,
        "last_used_at" TEXT,
        "workspace_id" TEXT NOT NULL
      );`)
      ctx.raw
        .prepare(
          `INSERT INTO "scenes_new" (${columns}, "workspace_id")
           SELECT ${columns}, ? FROM "scenes"`,
        )
        .run(workspaceId)
      ctx.raw.exec(`DROP TABLE "scenes";`)
      ctx.raw.exec(`ALTER TABLE "scenes_new" RENAME TO "scenes";`)
      // The two indexes 045 and 303 created; the rebuild dropped them with the old table.
      ctx.createIndex('scenes_updated_idx', 'scenes', ['updated_at'])
      ctx.createIndex('scenes_sort_idx', 'scenes', ['sort_order'])
    }

    // 2. the sibling tables: nullable here, stamped where the answer is known.
    for (const table of ['scene_slots', 'scene_prefs'] as const) {
      if (!ctx.addColumn(table, 'workspace_id', 'TEXT')) continue
      ctx.raw
        .prepare(`UPDATE "${table}" SET workspace_id = ? WHERE workspace_id IS NULL`)
        .run(workspaceId)
    }
  },
  /**
   * Every scene row must hold the workspace the copy used, checked with `IS NOT` so a row that somehow
   * escaped the stamp is a mismatch rather than an unknown.
   */
  verify(ctx): BackfillRun {
    if (!copiedInto.has(ctx)) throw new Error('760: missing pre-copy capture')
    const workspaceId = copiedInto.get(ctx) ?? null
    copiedInto.delete(ctx)
    let compared = 0
    let mismatched = 0
    const sampleIds: string[] = []
    if (workspaceId !== null && ctx.hasTable('scenes')) {
      const total = ctx.raw.prepare('SELECT COUNT(*) AS n FROM "scenes"').get() as { n?: number }
      compared = Number(total?.n ?? 0)
      const bad = ctx.raw
        .prepare('SELECT id FROM "scenes" WHERE workspace_id IS NOT ?')
        .all(workspaceId) as { id: string }[]
      mismatched = bad.length
      for (const row of bad.slice(0, 5)) sampleIds.push(`scenes/${row.id}`)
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
