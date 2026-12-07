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

const MIGRATION = 'content-tenancy-expand'

/**
 * The workspace the copy stamped rows with, per context, so `verify()` compares against the id the
 * copy actually used rather than re-reading a table another step could have changed. `null` means the
 * copy ran nothing (no workspace row, or more than one), which is a real answer and not a missing
 * capture.
 */
const copiedInto = new WeakMap<MigrationContext, string | null>()

export const contentTenancyExpandMigration: Migration = {
  id: 754,
  name: 'content-tenancy-expand',
  up(ctx) {
    copiedInto.set(ctx, null)
    for (const table of CONTENT_TENANCY_TABLES) ctx.addColumn(table, 'workspace_id', 'TEXT')
    if (!ctx.hasTable('workspaces')) return
    const workspaces = ctx.raw.prepare('SELECT id FROM workspaces').all() as { id: string }[]
    if (workspaces.length !== 1) return
    const workspaceId = workspaces[0]!.id
    for (const table of CONTENT_TENANCY_TABLES) {
      if (!ctx.hasTable(table)) continue
      ctx.raw
        .prepare(`UPDATE "${table}" SET workspace_id = ? WHERE workspace_id IS NULL`)
        .run(workspaceId)
    }
    copiedInto.set(ctx, workspaceId)
  },
  /**
   * REL-1005: when the copy stamped rows, every row in the thirteen tables must hold that one
   * workspace id, checked with `IS NOT` so a row left NULL is a mismatch rather than an unknown. When
   * it stamped nothing there is nothing to compare, and the run says so with zero rows rather than
   * claiming a check it did not make.
   */
  verify(ctx): BackfillRun {
    if (!copiedInto.has(ctx)) throw new Error('754: missing pre-copy capture')
    const workspaceId = copiedInto.get(ctx) ?? null
    copiedInto.delete(ctx)
    let compared = 0
    let mismatched = 0
    const sampleIds: string[] = []
    if (workspaceId !== null) {
      for (const table of CONTENT_TENANCY_TABLES) {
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
