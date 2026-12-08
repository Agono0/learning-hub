import { INSTALL_READING_PREFS_WORKSPACE } from '../schema/03-reading-pipeline'
import type { Migration, MigrationContext } from './runner'

/**
 * 785, the reader's settings belong to a workspace (#7771). Number allocated in
 * `docs/migrations/reserved.md`.
 *
 * `reading_prefs` was one row for the whole install: `id` was a text primary key defaulting to the
 * literal `'default'`, and `getReaderSettings` read that row. Font, size, line height and direction
 * were therefore the device's settings, not the reader's, so on a two-seat install one person
 * choosing a larger font changed what the other person read - silently, with nothing on the screen
 * saying whose choice it was.
 *
 * The owner's ruling was to key the table by workspace rather than add a column beside the literal,
 * because a primary key that is a literal is the shape that produced the leak. SQLite cannot alter a
 * primary key, so the table is rebuilt - create, copy, drop, rename - inside the runner's
 * transaction. No index exists on this table beyond the implicit key, which is stated here rather
 * than assumed: a rebuild silently drops an index nobody re-adds, so the shape is asserted in
 * `tests/reading-prefs-per-workspace-migration.test.ts`.
 *
 * Where the existing `'default'` row goes, which is the decision the owner asked to see written down:
 * - exactly one workspace row -> that id, because on that install there is exactly one person the
 *   settings can have belonged to and a row with no home would lose their choice;
 * - no workspace row, or several -> `'local'`, the bucket `feature_flags` already uses for a
 *   single-device install (migration 761). On a multi-seat install nothing on the row says which
 *   seat set it, and attaching it to one of them would change that person's reading screen with no
 *   trace of why - so it stays the install's own row, which no workspace's reader reads, and each
 *   seat sets its own on first use.
 *
 * `'local'` is the single-device install's own bucket and not an install-wide escape hatch: no read
 * path special-cases it to mean every workspace, and `repos/reading-book.ts` says so where a caller
 * might try.
 *
 * Idempotent by shape rather than by a marker: the copy runs only while the table still carries the
 * old `id` column, so a second run, and a fresh database that already has the new key, do nothing.
 */
const MIGRATION = 'reading-prefs-per-workspace'

/** The table this step produces, matching `schema/03-reading-pipeline.ts`. */
const PREFS_TABLE_DDL = `(
  "workspace_id" TEXT PRIMARY KEY NOT NULL,
  "settings" TEXT NOT NULL DEFAULT '{}',
  "updated_at" TEXT NOT NULL
)`

/** The key the copy stamps the old row with. */
function resolveWorkspaceKey(ctx: MigrationContext): string {
  if (!ctx.hasTable('workspaces')) return INSTALL_READING_PREFS_WORKSPACE
  const workspaces = ctx.raw.prepare('SELECT id FROM "workspaces"').all() as { id: string }[]
  return workspaces.length === 1 ? workspaces[0]!.id : INSTALL_READING_PREFS_WORKSPACE
}

export const readingPrefsPerWorkspaceMigration: Migration = {
  id: 785,
  name: MIGRATION,
  up(ctx) {
    if (!ctx.hasTable('reading_prefs')) return
    const columns = ctx.raw.prepare('PRAGMA table_info("reading_prefs")').all() as {
      name: string
    }[]
    // Already rebuilt, or a fresh database whose schema carries the new key: nothing to move.
    if (!columns.some((column) => column.name === 'id')) return

    const key = resolveWorkspaceKey(ctx)
    ctx.raw.exec(`CREATE TABLE "reading_prefs_785" ${PREFS_TABLE_DDL};`)
    ctx.raw
      .prepare(
        `INSERT OR REPLACE INTO "reading_prefs_785" ("workspace_id", "settings", "updated_at")
         SELECT ?, "settings", "updated_at" FROM "reading_prefs"`,
      )
      .run(key)
    ctx.raw.exec('DROP TABLE "reading_prefs";')
    ctx.raw.exec('ALTER TABLE "reading_prefs_785" RENAME TO "reading_prefs";')
  },
}
