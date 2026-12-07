import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'

/**
 * Tenancy expand step for the content family (#2421, MIG-002): one nullable `workspace_id` on each of
 * the thirteen tables in `schema/01-content.ts`.
 *
 * Nullable, and nothing reads it yet, because this is only step 1 of the programme. Making it
 * not-null needs every repo that writes these tables to take a required scope argument first, and
 * that is the wide change the issue describes; a NOT NULL column here would fail every existing
 * writer the moment it landed.
 *
 * The backfill fills what it can actually know: when the install has exactly one workspace, every
 * content row in it is that workspace's, so each NULL becomes its id. With no workspace (a
 * single-device install, which has no workspace row at all) and with several (a hosted install whose
 * rows cannot be attributed from data these tables do not carry), the column stays NULL. NULL means
 * "the install's own content", which is exactly what those rows were before this migration, so no
 * row changes meaning.
 */
export const CONTENT_TENANCY_TABLES = [
  'notes',
  'note_links',
  'note_bullets',
  'decks',
  'saved_selections',
  'deck_settings_undos',
  'deck_presets',
  'card_content_versions',
  'cards',
  'card_replace_undos',
  'revlog',
  'revlog_undos',
  'images',
] as const

/**
 * What the copy in `up()` actually did, per context: the workspace it attributed rows to (null when
 * it copied nothing), the rows it read, and the rows it changed. `verify()` cannot tell a row it
 * wrote from one that was already attributed without this, and contexts are created per runner
 * invocation, so the capture is keyed by the context and consumed once (REL-1005, same shape as 742).
 */
const copyCapture = new WeakMap<
  MigrationContext,
  { workspaceId: string | null; compared: number; copied: number }
>()

export const contentTenancyExpandMigration: Migration = {
  id: 754,
  name: 'content-tenancy-expand',
  up(ctx) {
    for (const table of CONTENT_TENANCY_TABLES) ctx.addColumn(table, 'workspace_id', 'TEXT')
    const workspaces = ctx.hasTable('workspaces')
      ? (ctx.raw.prepare('SELECT id FROM workspaces').all() as { id: string }[])
      : []
    // One workspace, so every content row in the install is that workspace's. None or several and
    // the answer is not knowable from what these tables carry, so nothing is attributed.
    const workspaceId = workspaces.length === 1 ? workspaces[0]!.id : null
    let compared = 0
    let copied = 0
    if (workspaceId !== null) {
      for (const table of CONTENT_TENANCY_TABLES) {
        if (!ctx.hasTable(table)) continue
        const counted = ctx.raw.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get() as {
          n?: number
        }
        compared += Number(counted?.n ?? 0)
        const run = ctx.raw
          .prepare(`UPDATE "${table}" SET workspace_id = ? WHERE workspace_id IS NULL`)
          .run(workspaceId) as { changes?: number }
        copied += Number(run?.changes ?? 0)
      }
    }
    copyCapture.set(ctx, { workspaceId, compared, copied })
  },
  /**
   * The copy's post-condition: with one workspace owning the install, no content row is left
   * unattributed and none was attributed to a different workspace. `IS NOT` is SQLite's null-safe
   * comparison, so a row that should hold the id and holds NULL counts as a mismatch rather than
   * silently comparing false.
   */
  verify(ctx): BackfillRun {
    const capture = copyCapture.get(ctx)
    // Consume before reading anything that can throw: a second verify cannot reuse this capture.
    copyCapture.delete(ctx)
    if (capture === undefined) throw new Error('754: missing pre-copy capture')
    let mismatched = 0
    const sampleIds: string[] = []
    if (capture.workspaceId !== null) {
      for (const table of CONTENT_TENANCY_TABLES) {
        if (!ctx.hasTable(table)) continue
        const counted = ctx.raw
          .prepare(`SELECT COUNT(*) AS n FROM "${table}" WHERE workspace_id IS NOT ?`)
          .get(capture.workspaceId) as { n?: number }
        const count = Number(counted?.n ?? 0)
        mismatched += count
        if (count > 0 && sampleIds.length < 5) {
          const rows = ctx.raw
            .prepare(
              `SELECT id FROM "${table}" WHERE workspace_id IS NOT ? ORDER BY id LIMIT ${5 - sampleIds.length}`,
            )
            .all(capture.workspaceId) as { id: unknown }[]
          for (const row of rows) sampleIds.push(`${table}:${String(row.id)}`)
        }
      }
    }
    // Nothing was copied on a single-device install or a multi-workspace one, so there is no row to
    // compare: the check states that rather than passing over rows it never wrote.
    const ranAt = new Date().toISOString()
    const batches = capture.copied === 0 ? [] : [capture.copied]
    return {
      result: verifyBackfill({
        migration: 'content-tenancy-expand',
        compared: capture.compared,
        mismatched,
        sampleIds,
        batches,
        onCopy: false,
        ranAt,
      }),
      scanned: capture.compared,
      truncated: false,
      complete: true,
      onCopy: false,
      batches,
      ranAt,
    }
  },
}
