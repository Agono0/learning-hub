import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'

/**
 * Tenancy expand step for the curriculum family (#7074): one nullable `workspace_id` on each of the
 * twenty-one tables in `schema/04-curriculum.ts` that do not carry one. `exam_dates` already has it
 * from the exam scope work (608), so it is not in this list.
 *
 * Nullable, for the reason 754 gives: the column has to exist before any read can name a workspace,
 * and a NOT NULL column here would fail every existing writer the moment it landed. The reads that
 * scope themselves to a caller's workspace come next, table by table, and only then can the column
 * become required.
 *
 * The backfill is 754's rule exactly: when the install has exactly one workspace, every curriculum
 * row in it is that workspace's, so each NULL becomes its id. With no workspace (a single-device
 * install, which has no workspace row at all) and with several (a hosted install whose rows cannot be
 * attributed from data these tables do not carry), the column stays NULL. NULL means "the install's
 * own curriculum", which is what those rows were before this migration, so no row changes meaning.
 *
 * The four tree levels are the rows a course owns; the rest hang off them by id. Scoping the reads
 * that walk the tree is what makes the columns mean anything, and it is deliberately not done here:
 * a migration that also changed twenty repos would be unreviewable, and the reads can land in pieces.
 */
export const CURRICULUM_TENANCY_TABLES = [
  'tracks',
  'courses',
  'course_teaching_adaptations',
  'units',
  'lessons',
  'skills',
  'skill_edges',
  'mastery',
  'exam_date_reminder_settings',
  'exam_date_reminders',
  'lesson_progress',
  'course_project_stages',
  'course_exam_attempts',
  'question_banks',
  'question_bank_items',
  'question_bank_versions',
  'course_question_bank_pins',
  'certificates',
  'course_certificate_validity',
  'certificate_history',
  'projects',
] as const

const MIGRATION = 'curriculum-tenancy-expand'

/**
 * The workspace the copy stamped rows with, per context, so `verify()` compares against the id the
 * copy actually used rather than re-reading a table another step could have changed. `null` means the
 * copy ran nothing (no workspace row, or more than one), which is a real answer and not a missing
 * capture.
 */
const copiedInto = new WeakMap<MigrationContext, string | null>()

export const curriculumTenancyExpandMigration: Migration = {
  id: 768,
  name: 'curriculum-tenancy-expand',
  up(ctx) {
    copiedInto.set(ctx, null)
    for (const table of CURRICULUM_TENANCY_TABLES) ctx.addColumn(table, 'workspace_id', 'TEXT')
    if (!ctx.hasTable('workspaces')) return
    const workspaces = ctx.raw.prepare('SELECT id FROM workspaces').all() as { id: string }[]
    if (workspaces.length !== 1) return
    const workspaceId = workspaces[0]!.id
    for (const table of CURRICULUM_TENANCY_TABLES) {
      if (!ctx.hasTable(table)) continue
      ctx.raw
        .prepare(`UPDATE "${table}" SET workspace_id = ? WHERE workspace_id IS NULL`)
        .run(workspaceId)
    }
    copiedInto.set(ctx, workspaceId)
  },
  /**
   * REL-1005: when the copy stamped rows, every row in the twenty-one tables must hold that one
   * workspace id, checked with `IS NOT` so a row left NULL is a mismatch rather than an unknown. When
   * it stamped nothing there is nothing to compare, and the run says so with zero rows rather than
   * claiming a check it did not make.
   */
  verify(ctx): BackfillRun {
    if (!copiedInto.has(ctx)) throw new Error('768: missing pre-copy capture')
    const workspaceId = copiedInto.get(ctx) ?? null
    copiedInto.delete(ctx)
    let compared = 0
    let mismatched = 0
    const sampleIds: string[] = []
    if (workspaceId !== null) {
      for (const table of CURRICULUM_TENANCY_TABLES) {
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
