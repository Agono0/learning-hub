import type { Migration } from './runner'

/**
 * Slot 344 belongs to lane A13 (block 343 to 348). Counter-proposed times on a tutoring request, alternating sides (SOC-402).
 * Every step is idempotent. There is no price, fee, refund or score column.
 */
export const tutorRequestCountersMigration: Migration = {
  id: 344,
  name: 'tutor-request-counters',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS tutor_request_counters (id TEXT PRIMARY KEY NOT NULL, request_id TEXT NOT NULL, side TEXT NOT NULL, starts_at INTEGER NOT NULL, minutes INTEGER NOT NULL, state TEXT NOT NULL, created_at INTEGER NOT NULL);
    `)
    ctx.createIndex('tutor_request_counters_req_idx', 'tutor_request_counters', [
      'request_id',
      'created_at',
    ])
  },
}
