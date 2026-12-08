import type { Migration } from './runner'

/**
 * 768, the focus-session record's workspace dimension (#5493). Number allocated in
 * `docs/migrations/reserved.md`: 766 is the content expand (#7337) and 767 the audit chain
 * (#7287 and its follow-ons), both ahead of this one, and main's highest is 765.
 *
 * `focus_session_records` was created install-wide by `25-ambient-focus-bundle-5.ts`, and the routes
 * that read and delete records never asked whose they were: `GET /api/sessions` took no caller and
 * no workspace, and `PATCH`/`DELETE /api/sessions/:id` acted on any id. A caller holding
 * `session.manage` in one workspace could read and mutate another workspace's study log by id.
 *
 * One nullable column and one index, so the repo layer can scope every read and every write to the
 * caller's workspace (`repos/sessions.ts` takes the scope as a required argument).
 *
 * No backfill, deliberately. A row written before this column belongs to the install, which is
 * exactly what `NULL` says; stamping it with a workspace would be a guess about whose study log it
 * is, and the two shapes that guess can take are both wrong. A single-device install has no
 * workspace row to stamp and reads its own records as `NULL`, so nothing it wrote moves. On an
 * install with workspaces, an old record stays the install's and is not shown to any workspace's
 * members until someone decides it should be - that decision is a proposal on the pull request, not
 * a silent copy here.
 *
 * Additive and idempotent: `addColumn` and `createIndex` check before they act, so a fresh database
 * (which gets the column from the schema) runs this as a no-op.
 */
export const focusSessionWorkspaceScopeMigration: Migration = {
  id: 768,
  name: 'focus-session-workspace-scope',
  up(ctx) {
    ctx.addColumn('focus_session_records', 'workspace_id', 'TEXT')
    // Every scoped read filters on the workspace and orders or bounds by the frozen local date, so
    // the pair is the access path rather than the workspace alone.
    ctx.createIndex('focus_session_records_workspace_idx', 'focus_session_records', [
      'workspace_id',
      'local_date',
    ])
  },
}
