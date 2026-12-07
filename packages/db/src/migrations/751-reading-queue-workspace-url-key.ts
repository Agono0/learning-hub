import type { Migration } from './runner'

/** Scope reading-inbox duplicate addresses to their workspace. */
export const readingQueueWorkspaceUrlKeyMigration: Migration = {
  id: 751,
  name: 'reading-queue-workspace-url-key',
  up(ctx) {
    ctx.raw.exec(`DROP INDEX IF EXISTS reading_queue_url_key_idx;`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS reading_queue_workspace_url_key_idx ON reading_queue (workspace_id, url_key);`,
    )
  },
}
