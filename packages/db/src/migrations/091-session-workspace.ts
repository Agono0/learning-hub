/**
 * 091, the workspace a session belongs to (spec 11.31, PRM-355).
 *
 * Two additive columns on `user_sessions`: `workspace_id`, so a removal can end that person's
 * sessions in that workspace and leave the others alone (rule 3), and `revoked_note`, so the
 * sign-out line can name the workspace that removed them (rule 2). Existing rows keep both null,
 * which reads as "not bound to a workspace" and is ended by a removal.
 *
 * Number from this lane's block (088 to 093). Fresh databases get both columns from `schema.ts`.
 */
import type { Migration } from './runner'

export const sessionWorkspaceMigration: Migration = {
  id: 91,
  name: 'session-workspace',
  up(ctx) {
    ctx.addColumn('user_sessions', 'workspace_id', 'TEXT')
    ctx.addColumn('user_sessions', 'revoked_note', 'TEXT')
  },
}
