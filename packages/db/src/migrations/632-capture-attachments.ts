import type { Migration } from './runner'

/**
 * The image a capture keeps (spec 17.05 OCR-001 rule 2, CAP-16).
 *
 * One table. A capture item may own attachments; each row is one file with its type, size, a hash
 * of the bytes and the bytes themselves as base64 text (the schema has no blob column type, the
 * same reason `form_upload_blobs` keeps text). `client_id` is the outbox key of the attachment, so
 * a retried upload of the same page answers with the row it already made and never adds a second.
 *
 * Number 632, assigned to section 3 slice S11. Additive and idempotent.
 */
export const captureAttachmentsMigration: Migration = {
  id: 632,
  name: 'capture-attachments',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS capture_attachments (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        capture_id INTEGER NOT NULL REFERENCES quick_captures(id) ON DELETE CASCADE,
        client_id TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        byte_size INTEGER NOT NULL,
        sha256 TEXT NOT NULL,
        data_base64 TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `)
    ctx.createIndex('capture_attachments_client_uq', 'capture_attachments', ['client_id'], {
      unique: true,
    })
    ctx.createIndex('capture_attachments_capture_idx', 'capture_attachments', ['capture_id'])
  },
}
