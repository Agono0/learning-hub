import type { Migration } from './runner'

/**
 * The assignment a page is turned in to (issue #5695): one row per assignment in a workspace,
 * carrying the teachers and the deadline. A turn in reads them from here, so the request that hands
 * work in no longer chooses who may grade it. Additive and idempotent. Turn ins made before this
 * migration keep the teacher list they stored; no assignment row is invented for them.
 */
export const pageAssignmentsMigration: Migration = {
  id: 753,
  name: 'page-assignments',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_assignments (
        workspace_id TEXT NOT NULL,
        id TEXT NOT NULL,
        title TEXT NOT NULL DEFAULT '',
        teacher_ids TEXT NOT NULL DEFAULT '[]',
        due_at INTEGER,
        closes_at INTEGER,
        zone TEXT,
        created_by TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (workspace_id, id)
      );
    `)
  },
}
