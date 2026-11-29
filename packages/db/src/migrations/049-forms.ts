/**
 * 049, forms (bundle 9 slice 9b, spec 14.2/14.3).
 *
 * The form tables: forms and their fields (FFM-001/002), published versions
 * (FFM-008), idempotency keys and submission tokens (FRS-004/009), drafts
 * (FFM-004), per-day abuse counters (FRS-005) and upload metadata
 * (FFM-006). Responses live in `form_submissions`: the spec's "no second
 * store" target is a true database row, but database row persistence does
 * not exist in the tree yet, so the spec-sanctioned side table holds the
 * rows until that slice lands (FRS-002 Data note).
 *
 * Numbering note: 049, assigned by merge order (047 databases, 048 the
 * workspace tenant slice); renumber if the merge order changes. Additive: existing databases get
 * empty tables, fresh databases have them from schema.ts.
 */
import type { Migration } from './runner'

export const formsMigration: Migration = {
  id: 49,
  name: 'forms',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "forms" (
      "id" TEXT PRIMARY KEY,
      "database_id" TEXT NOT NULL,
      "workspace_id" TEXT NOT NULL,
      "owner_id" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "description" TEXT NOT NULL DEFAULT '',
      "state" TEXT NOT NULL DEFAULT 'draft',
      "public_id" TEXT,
      "public_id_rotated_at" TEXT,
      "closes_at" TEXT,
      "max_responses" INTEGER,
      "closed_reason" TEXT,
      "settings" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.createIndex('forms_database_idx', 'forms', ['database_id'])
    ctx.createIndex('forms_workspace_idx', 'forms', ['workspace_id'])
    ctx.createIndex('forms_public_id_idx', 'forms', ['public_id'])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "form_fields" (
      "id" TEXT PRIMARY KEY,
      "form_id" TEXT NOT NULL REFERENCES "forms" ("id"),
      "property_id" TEXT NOT NULL,
      "property_type" TEXT NOT NULL,
      "label" TEXT NOT NULL,
      "help" TEXT NOT NULL DEFAULT '',
      "required" INTEGER NOT NULL DEFAULT 0,
      "read_only" INTEGER NOT NULL DEFAULT 0,
      "position" INTEGER NOT NULL,
      "section_id" TEXT,
      "default_value" TEXT,
      "rules" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('form_fields_form_idx', 'form_fields', ['form_id', 'position'])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "form_versions" (
      "id" TEXT PRIMARY KEY,
      "form_id" TEXT NOT NULL REFERENCES "forms" ("id"),
      "definition" TEXT NOT NULL,
      "consent_text" TEXT NOT NULL DEFAULT '',
      "published_by" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('form_versions_form_idx', 'form_versions', ['form_id', 'created_at'])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "form_submission_keys" (
      "form_id" TEXT NOT NULL REFERENCES "forms" ("id"),
      "key_hash" TEXT NOT NULL,
      "row_id" TEXT NOT NULL,
      "form_version_id" TEXT,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('form_submission_keys_unique_idx', 'form_submission_keys', [
      'form_id',
      'key_hash',
    ])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "form_submission_tokens" (
      "token_hash" TEXT PRIMARY KEY,
      "row_id" TEXT NOT NULL,
      "form_id" TEXT NOT NULL REFERENCES "forms" ("id"),
      "expires_at" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('form_submission_tokens_row_idx', 'form_submission_tokens', ['row_id'])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "form_drafts" (
      "id" TEXT PRIMARY KEY,
      "form_id" TEXT NOT NULL REFERENCES "forms" ("id"),
      "token_hash" TEXT NOT NULL,
      "answers" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "expires_at" TEXT NOT NULL
    );`)
    ctx.createIndex('form_drafts_token_idx', 'form_drafts', ['token_hash'])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "form_abuse_events" (
      "id" TEXT PRIMARY KEY,
      "form_id" TEXT NOT NULL REFERENCES "forms" ("id"),
      "kind" TEXT NOT NULL,
      "day" TEXT NOT NULL,
      "count" INTEGER NOT NULL DEFAULT 0
    );`)
    ctx.createIndex('form_abuse_events_form_day_idx', 'form_abuse_events', ['form_id', 'day'])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "form_uploads" (
      "id" TEXT PRIMARY KEY,
      "form_id" TEXT NOT NULL REFERENCES "forms" ("id"),
      "submission_id" TEXT,
      "hash" TEXT NOT NULL,
      "filename" TEXT NOT NULL,
      "mime" TEXT NOT NULL,
      "bytes" INTEGER NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "form_submissions" (
      "id" TEXT PRIMARY KEY,
      "form_id" TEXT NOT NULL,
      "form_version_id" TEXT,
      "database_id" TEXT NOT NULL,
      "title" TEXT NOT NULL DEFAULT '',
      "values" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'new',
      "submitter_account_id" TEXT,
      "edited_at" TEXT,
      "edit_previous" TEXT,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('form_submissions_form_idx', 'form_submissions', ['form_id', 'created_at'])
    ctx.createIndex('form_submissions_database_idx', 'form_submissions', ['database_id'])
    ctx.createIndex('form_uploads_form_idx', 'form_uploads', ['form_id'])
    ctx.createIndex('form_uploads_hash_idx', 'form_uploads', ['hash'])
  },
}
