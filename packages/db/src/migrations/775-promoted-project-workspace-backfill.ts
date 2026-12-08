import type { Migration } from './runner'

/**
 * A project promoted from an idea takes the workspace of that idea (#7074, #7636).
 *
 * Until #7636 the promotion wrote its `projects` row with no workspace at all: `updateIdea` inserted
 * the promoted project with the fields the core rule returns, and none of them is a workspace. Every
 * scoped read filters on that column, so a project grown from a workspace's idea was attributed to
 * the install's own rows and disappeared from the list of the workspace that promoted it. That is a
 * misattribution the fix in the code cannot repair on its own, because the row is already written.
 *
 * It is recoverable rather than guessable: `projects.idea_id` names the idea the project grew from,
 * and `ideas.workspace_id` says whose that idea is. So this backfills the project with its idea's
 * workspace, and only where the project has no workspace of its own and the idea has one. A project
 * with no idea, or an idea with no workspace, is left exactly as it is: there is nothing on those
 * rows that says whose they are, and inventing an owner is the thing the curriculum expand refused
 * to do as well.
 *
 * Not knowable from the repository: how many rows this touches on any given install. The count is
 * whatever satisfies `workspace_id IS NULL AND idea_id IS NOT NULL` with a non-null idea workspace;
 * that query is the count, and the migration is written so that it is correct at zero as well.
 */
const MIGRATION = 'promoted-project-workspace-backfill'

export const promotedProjectWorkspaceBackfillMigration: Migration = {
  id: 775,
  name: MIGRATION,
  up(ctx) {
    ctx.raw.exec(`
      UPDATE "projects"
         SET "workspace_id" = (
           SELECT "workspace_id" FROM "ideas" WHERE "ideas"."id" = "projects"."idea_id"
         )
       WHERE "workspace_id" IS NULL
         AND "idea_id" IS NOT NULL
         AND EXISTS (
           SELECT 1 FROM "ideas"
            WHERE "ideas"."id" = "projects"."idea_id"
              AND "ideas"."workspace_id" IS NOT NULL
         );
    `)
  },
}
