import type { Migration } from './runner'

/**
 * Capture idempotency records and the automatic merge log (spec 17.8 CRL-001, CRL-003, CRL-004).
 *
 * `capture_inputs` is what makes a repeated capture request one item: the client generated input id,
 * the item it produced, the hash of what was sent, the version that sent it and the day the record
 * expires. `capture_merge_log` is what makes an automatic merge reversible for 24 hours: the item
 * that kept the capture and the second capture as it arrived.
 *
 * Number 614: 613 is the highest on origin/main. Additive and idempotent: a database created from
 * schema.ts already has both tables.
 */
export const captureInputsAndMergeLogMigration: Migration = {
  id: 614,
  name: 'capture-inputs-and-merge-log',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS capture_inputs (
        id TEXT PRIMARY KEY NOT NULL,
        item_id INTEGER NOT NULL,
        content_hash TEXT NOT NULL,
        client_version TEXT,
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL
      );
    `)
    ctx.createIndex('capture_inputs_expiry_idx', 'capture_inputs', ['expires_at'])

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS capture_merge_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        kept_item_id INTEGER NOT NULL,
        merged_input_id TEXT NOT NULL,
        merged_at TEXT NOT NULL,
        original TEXT NOT NULL,
        undone_at TEXT
      );
    `)
    ctx.createIndex('capture_merge_log_kept_idx', 'capture_merge_log', ['kept_item_id'])
  },
}
