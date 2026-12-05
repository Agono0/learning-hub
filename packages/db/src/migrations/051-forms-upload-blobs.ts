/**
 * 051, form upload blobs (bundle 9 slice 9b-3, FFM-006 rule 4).
 *
 * Numbering note: provisional 051, assigned by merge order. Additive.
 */
import type { Migration } from './runner'

export const formsUploadBlobsMigration: Migration = {
  id: 51,
  name: 'forms-upload-blobs',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "form_upload_blobs" (
      "hash" TEXT PRIMARY KEY,
      "mime" TEXT NOT NULL,
      "bytes" INTEGER NOT NULL,
      "data_base64" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
  },
}
