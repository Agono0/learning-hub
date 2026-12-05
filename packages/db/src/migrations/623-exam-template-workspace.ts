/**
 * 623, the workspace an exam template belongs to (spec 24/22 ARE-222).
 *
 * `exam_blueprints` (371) holds the structure of an exam without its questions, which is what a
 * template is. It had no owner, so a template saved in one workspace would be listed in every
 * other one. One text column, defaulted to the install's own workspace so rows written before this
 * migration keep the scope they have today, the same default 608 gave profiles, attempts and packs.
 * Additive and idempotent.
 */
import type { Migration } from './runner'

export const examTemplateWorkspaceMigration: Migration = {
  id: 623,
  name: 'exam-template-workspace',
  up(ctx) {
    ctx.addColumn('exam_blueprints', 'workspace_id', "TEXT NOT NULL DEFAULT 'local'")
    ctx.createIndex('exam_blueprints_workspace_idx', 'exam_blueprints', [
      'workspace_id',
      'retired_at',
    ])
  },
}
