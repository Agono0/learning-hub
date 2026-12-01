import type { Migration } from './runner'

/**
 * Slot 215 (lane L9 reserved block 211 to 216). Certificate state after issue (LMS-131, LMS-132,
 * LMS-134): a state and expiry on the one certificate row per course, the optional validity period
 * a course states, and a history of earlier issues (re-issue keeps the code, re-certification
 * retires the old code as expired). Additive: the new columns carry defaults, so every existing
 * certificate reads as issued and never expires. Idempotent.
 */
export const certificateLifecycleMigration: Migration = {
  id: 215,
  name: 'certificate-lifecycle',
  up(ctx) {
    const have = new Set(
      (ctx.raw.prepare(`PRAGMA table_info(certificates)`).all() as { name: string }[]).map(
        (c) => c.name,
      ),
    )
    // A database without the certificates table has nothing to alter; the columns arrive with it.
    const add = (name: string, ddl: string) => {
      if (have.size > 0 && !have.has(name))
        ctx.raw.exec(`ALTER TABLE certificates ADD COLUMN ${name} ${ddl}`)
    }
    add('state', `TEXT NOT NULL DEFAULT 'issued'`)
    add('revoked_at', 'TEXT')
    add('revoke_reason', 'TEXT')
    add('revoke_note', 'TEXT')
    add('revoked_by', 'TEXT')
    add('reissued_at', 'TEXT')
    add('expires_at', 'TEXT')
    add('holder_name', 'TEXT')
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_certificate_validity (
        course_id INTEGER PRIMARY KEY NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        months INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        updated_by TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS certificate_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        certificate_id INTEGER NOT NULL REFERENCES certificates(id) ON DELETE CASCADE,
        code TEXT NOT NULL,
        issued_at TEXT NOT NULL,
        expires_at TEXT,
        snapshot_json TEXT NOT NULL,
        reason TEXT NOT NULL,
        recorded_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS certificate_history_cert_idx
        ON certificate_history (certificate_id, recorded_at);
      CREATE INDEX IF NOT EXISTS certificate_history_code_idx ON certificate_history (code);
    `)
  },
}
