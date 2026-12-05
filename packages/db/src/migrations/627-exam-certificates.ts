import type { Migration } from './runner'

/**
 * Certificates issued from a closed sitting (spec 24.38 ARE-329, 24.63 ARE-486..491).
 *
 * One table. The attestation columns are frozen at issue time rather than read through the attempt,
 * because a certificate is what the issuer said on a date: a later regrade must revoke it and issue a
 * new one, never change what an already-shared code answers (ARE-486 rule 4). `code` is unique and
 * random, and it is the only key the public check takes.
 *
 * Number 627, assigned in the section plan. Additive and idempotent.
 */
export const examCertificatesMigration: Migration = {
  id: 627,
  name: 'exam-certificates',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS exam_certificates (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        attempt_id INTEGER NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
        workspace_id TEXT NOT NULL DEFAULT 'local',
        code TEXT NOT NULL,
        exam_name_en TEXT NOT NULL,
        exam_name_ar TEXT NOT NULL,
        issuer_name TEXT NOT NULL,
        points REAL NOT NULL,
        max_points REAL NOT NULL,
        fraction REAL NOT NULL,
        rule TEXT NOT NULL,
        result_version INTEGER,
        issued_at TEXT NOT NULL,
        issued_by TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'issued',
        revoked_at TEXT,
        revocation_class TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `)
    ctx.createIndex('exam_certificates_code_uq', 'exam_certificates', ['code'], { unique: true })
    ctx.createIndex('exam_certificates_attempt_idx', 'exam_certificates', ['attempt_id'])
    ctx.createIndex('exam_certificates_workspace_idx', 'exam_certificates', ['workspace_id'])
  },
}
