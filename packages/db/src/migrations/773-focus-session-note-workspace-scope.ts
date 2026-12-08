import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'

/**
 * 773, the session note's workspace dimension (#5493). Number allocated in
 * `docs/migrations/reserved.md`: this first went up as 769, and 769 landed on main as the offline
 * exam packs' (#2421) while the pull request was open, so the row takes the next free number above
 * 772.
 *
 * `focus_session_notes` was created install-wide by `25-ambient-focus-bundle-5.ts`, and every route
 * that touched a note acted on an id alone: `GET /api/session-notes` listed every note in the
 * install, `PATCH`/`DELETE /api/session-notes/:id` acted on any id, and `POST` upserted onto any id
 * the caller named. A note is the private text of a study session, so a key pinned to one workspace
 * could read, rewrite and delete another workspace's notes.
 *
 * One nullable column and one index. The backfill copies a fact the row already carries: a note that
 * has a session takes that session's workspace. An unattached note has no workspace anywhere on it,
 * so it stays NULL - the install's own, which is the owner's - rather than being stamped with a
 * guess about whose note it is. Notes are written before their session exists, so this is also the
 * column the writer's scope lands in from now on.
 *
 * Additive and idempotent: `addColumn` and `createIndex` check before they act, and the UPDATE only
 * touches rows that are still NULL.
 */
const MIGRATION = 'focus-session-note-workspace-scope'

export const focusSessionNoteWorkspaceScopeMigration: Migration = {
  id: 773,
  name: MIGRATION,
  up(ctx) {
    ctx.addColumn('focus_session_notes', 'workspace_id', 'TEXT')
    ctx.createIndex('focus_session_notes_workspace_idx', 'focus_session_notes', [
      'workspace_id',
      'created_at',
    ])
    if (!ctx.hasTable('focus_session_records')) return
    if (!ctx.hasColumn('focus_session_records', 'workspace_id')) return
    ctx.raw
      .prepare(
        `UPDATE "focus_session_notes" SET workspace_id = (
           SELECT s.workspace_id FROM "focus_session_records" s
            WHERE s.id = "focus_session_notes".session_id
         )
         WHERE workspace_id IS NULL AND session_id IS NOT NULL`,
      )
      .run()
  },
  /**
   * REL-1005: the copy states how to check itself. Every note that has a session must hold that
   * session's workspace once the copy has run, and none may hold a workspace its session does not
   * have - the second half is the one a wrong join would fail.
   */
  verify(ctx): BackfillRun {
    let compared = 0
    let mismatched = 0
    const sampleIds: string[] = []
    if (ctx.hasTable('focus_session_notes') && ctx.hasTable('focus_session_records')) {
      const total = ctx.raw
        .prepare('SELECT COUNT(*) AS n FROM "focus_session_notes" WHERE session_id IS NOT NULL')
        .get() as { n?: number }
      compared = Number(total?.n ?? 0)
      const disagree = ctx.raw
        .prepare(
          `SELECT n.id AS id FROM "focus_session_notes" n
             JOIN "focus_session_records" s ON s.id = n.session_id
            WHERE n.workspace_id IS NOT s.workspace_id`,
        )
        .all() as { id: unknown }[]
      mismatched = disagree.length
      for (const row of disagree.slice(0, 5)) {
        sampleIds.push(`focus_session_notes/${String(row.id)}`)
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
