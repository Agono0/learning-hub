/**
 * 606, the guest switch on a page workspace (PRO-002).
 *
 * A shared page link is served to a reader with no seat only while the page workspace allows guest
 * sessions. The switch is a column on `page_workspaces`, the table the pages and their public links
 * belong to, because `workspace_settings` is keyed by the admin workspace and a page workspace never
 * has a row there. The default is on (1) so every existing workspace keeps serving its links; an
 * owner turning it off is stored as 0 and read as off. Additive and idempotent.
 */
import type { Migration } from './runner'

export const pageWorkspaceGuestSessionsMigration: Migration = {
  id: 606,
  name: 'page-workspace-guest-sessions',
  up(ctx) {
    ctx.addColumn('page_workspaces', 'guest_sessions_enabled', 'INTEGER NOT NULL DEFAULT 1')
  },
}
