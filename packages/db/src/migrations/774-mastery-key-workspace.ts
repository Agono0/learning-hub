import type { Migration } from './runner'

/**
 * The mastery row's key moves off the skill alone and onto the skill inside a workspace (#7072).
 *
 * `mastery` has carried a nullable `workspace_id` since 770 (the curriculum expand), and until this
 * migration its only unique key was `mastery_skill_idx` on `skill_id` alone. That key says one
 * mastery row per skill for the whole install, so the first workspace to grade a skill owned the row
 * for every workspace: the write path selects by `skill_id`, finds that row, and updates it. It also
 * made the second workspace's first write vanish without a sound, because the insert carried
 * `onConflictDoNothing` and the conflict was the other workspace's row. #7519 gave the write path the
 * workspace; this is the key that lets two workspaces each hold their own row.
 *
 * Two partial indexes rather than one composite key, because a unique index over a nullable column
 * does not constrain two NULLs: SQLite treats every NULL as distinct, so `(workspace_id, skill_id)`
 * alone would allow a second install-scope row for the same skill, which is the duplicate the old
 * key existed to prevent. The shape is the one the focus allowlist already uses
 * (`schema/08-addiction-helper.ts:87-91`).
 *
 * No backfill and no learner column. A row whose workspace is NULL is the install's own and stays
 * that way; "whose mastery is this" is a separate question this migration does not answer, and
 * nothing here guesses at it.
 *
 * Safe on existing data by construction: the key being dropped forbade two rows for one skill, so
 * neither new index can find a pair to refuse.
 */
const MIGRATION = 'mastery-key-workspace'

export const masteryKeyWorkspaceMigration: Migration = {
  id: 774,
  name: MIGRATION,
  up(ctx) {
    ctx.raw.exec(`DROP INDEX IF EXISTS "mastery_skill_idx";`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "mastery_skill_install_uq" ON "mastery" ("skill_id") WHERE "workspace_id" IS NULL;`,
    )
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "mastery_skill_scope_uq" ON "mastery" ("workspace_id", "skill_id") WHERE "workspace_id" IS NOT NULL;`,
    )
  },
}
