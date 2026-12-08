import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'
import { INSTALL_WORKSPACE_ID } from './760-scenes-workspace-dimension'

/**
 * 771, per-workspace built-in scenes (#7052).
 *
 * 760 gave every scene a required `workspace_id` but left the key on `id` alone, so a built-in was
 * still one row for the whole install: the first workspace to seed it owned it, and every workspace
 * saw it. A built-in owned by workspace A and shown in workspace B is the sentence the ruling
 * objects to - "a scene with no owner is a scene that can be shown to the wrong account" - with a
 * friendlier surface. The same hole sat under the slot and hidden tables, whose keys were the slot
 * and the scene id alone: binding or hiding a scene in one workspace moved it in every workspace.
 *
 * The owner's ruling on the shape: **the id stays the same string in every workspace**. Rewriting
 * every saved reference (slot bindings, hidden flags, share links, the picker's recent row) to buy
 * per-workspace ids is a large migration for a naming preference, and a stable id survives a
 * workspace move. So the key becomes `(workspace_id, id)` and the id column is unchanged.
 *
 * Three table rebuilds inside the runner's transaction, because SQLite cannot alter a primary key:
 * - `scenes`: key `(workspace_id, id)`. Every row is copied as it stands, then every `built_in` row
 *   is copied into each other workspace that does not already hold that id, which is what "one row
 *   per workspace" means for a scene the app ships. A user's own scene is not copied anywhere.
 * - `scene_slots`: key `(workspace_id, slot)`, `workspace_id` required. Rows that predate 760's
 *   column carry NULL there; they are stamped with the install's own workspace, the same resolution
 *   760 used, because a slot belongs to whichever workspace wrote it and there is only one answer
 *   available.
 * - `scene_prefs`: key `(workspace_id, scene_id)`, `workspace_id` required, stamped the same way.
 *
 * Every index the rebuild drops is recreated after the rename: `scenes_updated_idx`, `scenes_sort_idx`,
 * `scene_slots_scene_idx` and `scene_prefs_hidden_idx`. A rebuild silently drops an index nobody
 * re-adds, so the shape is asserted in `tests/scene-builtins-per-workspace-migration.test.ts`.
 */
const MIGRATION = 'scene-builtins-per-workspace'

/** The columns 045 and 303 built, then 760 rebuilt, in the order the schema declares them. */
const SCENES_COLUMNS = [
  'id',
  'name',
  'document',
  'built_in',
  'created_at',
  'updated_at',
  'deleted_at',
  'workspace_id',
  'sort_order',
  'last_used_at',
] as const

/**
 * What the copy expects to find afterwards: rows per table, counted before the rebuild and raised by
 * the built-ins the copy adds. `verify()` compares the counts against these.
 *
 * A check on `workspace_id IS NULL` cannot fail once the rebuild has made the column required, so it
 * would prove nothing about a row the copy lost. Counting does: a copy that carried 40 rows into a
 * table of 39 is a mismatch, and the runner rolls the whole rebuild back on one.
 */
interface CopyCapture {
  readonly expected: ReadonlyMap<string, number>
}

const captured = new WeakMap<MigrationContext, CopyCapture>()

function resolveWorkspace(ctx: MigrationContext): string {
  if (!ctx.hasTable('workspaces')) return INSTALL_WORKSPACE_ID
  const workspaces = ctx.raw.prepare('SELECT id FROM workspaces').all() as { id: string }[]
  if (workspaces.length === 1) return workspaces[0]!.id
  return INSTALL_WORKSPACE_ID
}

export const sceneBuiltinsPerWorkspaceMigration: Migration = {
  id: 771,
  name: MIGRATION,
  up(ctx) {
    const workspaceId = resolveWorkspace(ctx)
    const expected = new Map<string, number>()
    const countRows = (table: string): number => {
      const row = ctx.raw.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get() as { n?: number }
      return Number(row?.n ?? 0)
    }

    // 1. scenes: key (workspace_id, id), then the built-ins into every workspace.
    if (ctx.hasTable('scenes')) {
      const before = countRows('scenes')
      let copies = 0
      if (!hasCompositeKey(ctx, 'scenes', 'workspace_id', 'id')) {
        const columns = SCENES_COLUMNS.join(', ')
        ctx.raw.exec(`CREATE TABLE "scenes_new" (
          "id" TEXT NOT NULL,
          "name" TEXT NOT NULL,
          "document" TEXT NOT NULL,
          "built_in" INTEGER NOT NULL DEFAULT false,
          "created_at" TEXT NOT NULL,
          "updated_at" TEXT NOT NULL,
          "deleted_at" TEXT,
          "workspace_id" TEXT NOT NULL,
          "sort_order" INTEGER NOT NULL DEFAULT 0,
          "last_used_at" TEXT,
          PRIMARY KEY ("workspace_id", "id")
        );`)
        ctx.raw
          .prepare(`INSERT INTO "scenes_new" (${columns}) SELECT ${columns} FROM "scenes"`)
          .run()
        if (ctx.hasTable('workspaces')) {
          // A shipped scene is every workspace's, so each workspace that does not hold the row gets
          // its own copy with the same id. A person's own scene is not copied: it belongs where it is.
          const copied = ctx.raw
            .prepare(
              `INSERT INTO "scenes_new" (${columns})
               SELECT s.id, s.name, s.document, s.built_in, s.created_at, s.updated_at, s.deleted_at,
                      w.id, s.sort_order, s.last_used_at
               FROM "scenes_new" s
               CROSS JOIN "workspaces" w
               WHERE s.built_in = 1 AND s.workspace_id <> w.id
                 AND NOT EXISTS (
                   SELECT 1 FROM "scenes_new" x WHERE x.workspace_id = w.id AND x.id = s.id
                 )`,
            )
            .run()
          copies = Number(copied.changes ?? 0)
        }
        ctx.raw.exec('DROP TABLE "scenes";')
        ctx.raw.exec('ALTER TABLE "scenes_new" RENAME TO "scenes";')
        ctx.createIndex('scenes_updated_idx', 'scenes', ['updated_at'])
        ctx.createIndex('scenes_sort_idx', 'scenes', ['sort_order'])
      }
      // Every row that was there plus one per workspace the built-ins were copied into.
      expected.set('scenes', before + copies)
    }

    // 2. scene_slots: key (workspace_id, slot), workspace required.
    if (ctx.hasTable('scene_slots')) {
      const before = countRows('scene_slots')
      if (!hasCompositeKey(ctx, 'scene_slots', 'workspace_id', 'slot')) {
        ctx.raw.exec(`CREATE TABLE "scene_slots_new" (
          "slot" TEXT NOT NULL,
          "workspace_id" TEXT NOT NULL,
          "scene_id" TEXT,
          "start_minute" INTEGER NOT NULL DEFAULT 360,
          "updated_at" TEXT NOT NULL,
          PRIMARY KEY ("workspace_id", "slot")
        );`)
        ctx.raw
          .prepare(
            `INSERT INTO "scene_slots_new" ("slot", "workspace_id", "scene_id", "start_minute", "updated_at")
             SELECT "slot", COALESCE("workspace_id", ?), "scene_id", "start_minute", "updated_at"
             FROM "scene_slots"`,
          )
          .run(workspaceId)
        ctx.raw.exec('DROP TABLE "scene_slots";')
        ctx.raw.exec('ALTER TABLE "scene_slots_new" RENAME TO "scene_slots";')
        ctx.createIndex('scene_slots_scene_idx', 'scene_slots', ['scene_id'])
      }
      expected.set('scene_slots', before)
    }

    // 3. scene_prefs: key (workspace_id, scene_id), workspace required.
    if (ctx.hasTable('scene_prefs')) {
      const before = countRows('scene_prefs')
      if (!hasCompositeKey(ctx, 'scene_prefs', 'workspace_id', 'scene_id')) {
        ctx.raw.exec(`CREATE TABLE "scene_prefs_new" (
          "scene_id" TEXT NOT NULL,
          "workspace_id" TEXT NOT NULL,
          "hidden" INTEGER NOT NULL DEFAULT false,
          "updated_at" TEXT NOT NULL,
          PRIMARY KEY ("workspace_id", "scene_id")
        );`)
        ctx.raw
          .prepare(
            `INSERT INTO "scene_prefs_new" ("scene_id", "workspace_id", "hidden", "updated_at")
             SELECT "scene_id", COALESCE("workspace_id", ?), "hidden", "updated_at" FROM "scene_prefs"`,
          )
          .run(workspaceId)
        ctx.raw.exec('DROP TABLE "scene_prefs";')
        ctx.raw.exec('ALTER TABLE "scene_prefs_new" RENAME TO "scene_prefs";')
        ctx.createIndex('scene_prefs_hidden_idx', 'scene_prefs', ['hidden'])
      }
      expected.set('scene_prefs', before)
    }

    captured.set(ctx, { expected })
  },

  /**
   * The check counts rows, because that is the only question a copy can get wrong in a way nothing
   * else notices: every row the table held before the rebuild, plus one per workspace a built-in was
   * copied into, must be there afterwards. A lost row, an extra row and a row the stamp missed are
   * each a mismatch, and one mismatch throws in the runner and rolls the whole rebuild back. The
   * `workspace_id IS NULL` count is still taken, but as a second signal rather than the only one: on
   * its own it cannot fail once the column is required, so it proves nothing about the copy.
   */
  verify(ctx): BackfillRun {
    const capture = captured.get(ctx)
    captured.delete(ctx)
    if (!capture) throw new Error('771: missing pre-copy capture')
    const countRows = (table: string): number => {
      const row = ctx.raw.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get() as { n?: number }
      return Number(row?.n ?? 0)
    }
    const countNullWorkspace = (table: string): number => {
      const row = ctx.raw
        .prepare(`SELECT COUNT(*) AS n FROM "${table}" WHERE "workspace_id" IS NULL`)
        .get() as { n?: number }
      return Number(row?.n ?? 0)
    }
    let compared = 0
    let mismatched = 0
    const sampleIds: string[] = []
    const batches: number[] = []
    for (const [table, expected] of capture.expected) {
      const actual = countRows(table)
      const nulls = countNullWorkspace(table)
      batches.push(actual)
      // A lost row and an extra row are both mismatches, and a row the stamp missed is one more, so
      // the two numbers stay comparable: `compared` counts every row either side could account for.
      compared += Math.max(expected, actual) + nulls
      mismatched += Math.abs(actual - expected) + nulls
      if (actual !== expected)
        sampleIds.push(`${table}: expected ${expected} rows after the copy, found ${actual}`)
      if (nulls > 0) sampleIds.push(`${table}: ${nulls} rows carry no workspace`)
    }
    const ranAt = new Date().toISOString()
    const batchesRun = batches.length === 0 ? [] : batches
    return {
      result: verifyBackfill({
        migration: MIGRATION,
        compared,
        mismatched,
        sampleIds,
        batches: batchesRun,
        onCopy: false,
        ranAt,
      }),
      scanned: compared,
      truncated: false,
      complete: true,
      onCopy: false,
      batches: batchesRun,
      ranAt,
    }
  },
}

/** True when the table's primary key is already `(first, second)` in that order. */
function hasCompositeKey(
  ctx: MigrationContext,
  table: string,
  first: string,
  second: string,
): boolean {
  const columns = ctx.raw.pragma(`table_info("${table}")`) as { name: string; pk: number }[]
  const key = columns
    .filter((column) => Number(column.pk) > 0)
    .sort((a, b) => Number(a.pk) - Number(b.pk))
    .map((column) => column.name)
  return key.length === 2 && key[0] === first && key[1] === second
}
