import type { Migration } from './runner'

/**
 * The server side capture queue (spec 17.08 CRL-007, board #2065 CAP-8, option a).
 *
 * Until now the rules "a retried item does not jump the queue, a user retry moves to the front, five
 * failures park the item, at most twenty items a minute" were enforced only in the extension's own
 * storage, so two browsers draining at once were not ordered against each other and a parked item was
 * parked in one browser only. One table fixes that. Order is `queued_at` (an automatic retry keeps it, a
 * user retry rewrites it to just before the oldest waiting item), so no position column is needed.
 *
 * `state` is queued, sending, done or parked. `next_attempt_at` is the earliest the item may be taken
 * again; for a sending or done item it is the time it was taken, which is what the twenty a minute
 * budget counts. `(account, client_id)` is unique so a client that sends the same capture twice, as a
 * retry does, gets the same row.
 *
 * Number 629, allocated to section 3 slice S2 in docs/migrations/reserved.md. Additive and idempotent.
 */
export const captureQueueMigration: Migration = {
  id: 629,
  name: 'capture-queue',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS capture_queue (
        id TEXT PRIMARY KEY NOT NULL,
        account TEXT NOT NULL,
        client_id TEXT NOT NULL,
        path TEXT NOT NULL,
        body_ref TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        state TEXT NOT NULL DEFAULT 'queued',
        parked_reason TEXT,
        queued_at TEXT NOT NULL,
        next_attempt_at TEXT NOT NULL
      );
    `)
    ctx.createIndex('capture_queue_client_uq', 'capture_queue', ['account', 'client_id'], {
      unique: true,
    })
    ctx.createIndex('capture_queue_order_idx', 'capture_queue', ['account', 'state', 'queued_at'])
  },
}
