/**
 * 050, forms owner tools (bundle 9 slice 9b-2): deletion requests
 * (FRS-006 rule 10) and the forms audit log (FRS-005 rule 8, FFM-008).
 *
 * Numbering note: provisional 050, assigned by merge order. Additive: empty
 * tables for existing databases, same shape in schema.ts for fresh ones.
 */
import type { Migration } from './runner'

export const formsOwnerToolsMigration: Migration = {
  id: 50,
  name: 'forms-owner-tools',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "form_deletion_requests" (
      "id" TEXT PRIMARY KEY,
      "form_id" TEXT NOT NULL,
      "submission_id" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'open',
      "created_at" TEXT NOT NULL,
      "resolved_at" TEXT,
      "resolved_by" TEXT
    );`)
    ctx.createIndex('form_deletion_requests_form_idx', 'form_deletion_requests', [
      'form_id',
      'status',
    ])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "form_audit_log" (
      "id" TEXT PRIMARY KEY,
      "form_id" TEXT NOT NULL,
      "actor" TEXT NOT NULL,
      "action" TEXT NOT NULL,
      "detail" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('form_audit_log_form_idx', 'form_audit_log', ['form_id', 'created_at'])
  },
}
