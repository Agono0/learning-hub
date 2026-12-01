import type { Migration } from './runner'

/**
 * Turning in a shared page (spec 09 COL-1080 to COL-1085): one row per turn in, carrying the frozen
 * copy the teacher reads, the members it counts for, the deadline it landed against and the
 * withdraw/reopen history. Additive and idempotent.
 */
export const pageTurnInsMigration: Migration = {
  id: 481,
  name: 'page-turn-ins',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_turn_ins (
        id TEXT PRIMARY KEY NOT NULL,
        assignment_id TEXT NOT NULL,
        page_id TEXT NOT NULL,
        workspace_id TEXT NOT NULL,
        submitted_by TEXT NOT NULL,
        member_ids TEXT NOT NULL,
        teacher_ids TEXT NOT NULL DEFAULT '[]',
        frozen TEXT NOT NULL,
        version_id TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'turned_in',
        attempt_no INTEGER NOT NULL DEFAULT 1,
        due_at INTEGER,
        closes_at INTEGER,
        zone TEXT,
        late INTEGER NOT NULL DEFAULT 0,
        credit TEXT,
        submitted_at INTEGER NOT NULL,
        opened_at INTEGER,
        withdrawn_at INTEGER,
        reopened_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS page_turn_ins_assignment_idx
        ON page_turn_ins (assignment_id, submitted_at);
      CREATE INDEX IF NOT EXISTS page_turn_ins_page_idx ON page_turn_ins (page_id, submitted_at);
    `)
  },
}
