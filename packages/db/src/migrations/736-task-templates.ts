import type { Migration } from './runner'

/**
 * 736, task templates (spec 19.6, PLN-151).
 *
 * One row per task skeleton a learner saved: a title pattern with `{{name}}` placeholders, an
 * optional estimate, the checklist lines that become subtasks, the project title and the tag names
 * the new task gets, and the last-used stamp the picker orders on. The project and the tags are
 * stored by name so the row exports as a small JSON file another account can import.
 *
 * Additive: one new table and one index on it, nothing existing changes. Idempotent, so a fresh
 * database that already got the table from `schema.ts` is untouched.
 */
export const taskTemplatesMigration: Migration = {
  id: 736,
  name: 'task-templates',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "task_templates" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "title_pattern" TEXT NOT NULL,
      "estimate_ms" INTEGER,
      "checklist" TEXT NOT NULL DEFAULT '[]',
      "project_title" TEXT,
      "tags" TEXT NOT NULL DEFAULT '[]',
      "last_used_at" TEXT,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.createIndex('task_templates_last_used_idx', 'task_templates', ['last_used_at'])
  },
}
