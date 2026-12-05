/**
 * 543, the workspace an exam profile, its sittings and its offline packs belong to.
 *
 * One text column on each of the three tables, defaulted to the install's own workspace so rows
 * written before this migration keep the scope they have today. Every statement that reads or
 * writes one of these rows names the column. Additive, guarded, idempotent.
 *
 * Number: 543, allocated by the integration lead (539 is the billing tables, 542 the certificate
 * learner key).
 */
import type { Migration } from './runner'

export const examWorkspaceScopeMigration: Migration = {
  id: 608,
  name: 'exam-workspace-scope',
  up(ctx) {
    ctx.addColumn('exam_profiles', 'workspace_id', "TEXT NOT NULL DEFAULT 'local'")
    ctx.addColumn('exam_attempts', 'workspace_id', "TEXT NOT NULL DEFAULT 'local'")
    ctx.addColumn('exam_packs', 'workspace_id', "TEXT NOT NULL DEFAULT 'local'")
    ctx.createIndex('exam_profiles_workspace_idx', 'exam_profiles', ['workspace_id', 'archived_at'])
    ctx.createIndex('exam_attempts_workspace_profile_idx', 'exam_attempts', [
      'workspace_id',
      'profile_id',
    ])
    ctx.createIndex('exam_attempts_workspace_status_idx', 'exam_attempts', [
      'workspace_id',
      'status',
    ])
    ctx.createIndex('exam_packs_workspace_idx', 'exam_packs', ['workspace_id', 'state'])
  },
}
