/**
 * 131, stored dual coding sketches (spec 45, SPR-504).
 *
 * Reserved number: 131 was assigned to this change. Additive; no existing table is
 * altered.
 *
 *   dual_coding_sketches  the drawing made in the dual coding canvas: the concept,
 *                         the drawn elements as JSON, and the card it was saved with
 *                         (null when the card was not created).
 *
 * Device-local (sync.ts SKIP_TABLES): the card syncs, the drawing stays on the device.
 */
import type { Migration } from './runner'

export const dualCodingSketchesMigration: Migration = {
  id: 131,
  name: 'dual-coding-sketches',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "dual_coding_sketches" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "card_id" INTEGER,
      "concept" TEXT NOT NULL,
      "elements" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('dual_coding_sketches_card_idx', 'dual_coding_sketches', ['card_id'])
  },
}
