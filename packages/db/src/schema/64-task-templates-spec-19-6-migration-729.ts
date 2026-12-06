/** Split from schema.ts — task templates (spec 19.6, PLN-151, migration 729) */

import { sqliteTable as table, index, integer, text } from 'drizzle-orm/sqlite-core'

/**
 * Task templates (spec 19.6, PLN-151, migration 729): a task skeleton a learner applies by hand.
 *
 * The project is stored by title and the tags by name, not by row id, because a template is
 * exportable as one JSON file (rule 6) and an id means nothing in another account. Applying a
 * template copies its fields into a new task, so editing a row here changes no task that exists.
 */
export const taskTemplates = table(
  'task_templates',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The title pattern, with `{{name}}` placeholders filled when the template is applied. */
    titlePattern: text('title_pattern').notNull(),
    /** The estimate copied onto the task, in milliseconds; null = no estimate. */
    estimateMs: integer('estimate_ms'),
    /** Checklist lines, each copied onto one subtask title, in order. */
    checklist: text('checklist', { mode: 'json' }).$type<string[]>().notNull().default([]),
    /** The project title the new task lands in; null = the inbox. Resolved (or created) on apply. */
    projectTitle: text('project_title'),
    /** Tag names the new task gets; a missing tag is created on apply. */
    tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
    /** ISO timestamp of the last apply; null = never used. The picker orders on it (rule 8). */
    lastUsedAt: text('last_used_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('task_templates_last_used_idx').on(t.lastUsedAt)],
)

export type TaskTemplateRow = typeof taskTemplates.$inferSelect
