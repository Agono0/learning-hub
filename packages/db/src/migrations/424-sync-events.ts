import type { Migration } from './runner'

/**
 * 424, the local sync history-event stream (lane L26, spec 26-local-sync LSYN-030).
 *
 * An append-only log of what changed, for listeners that were not there when it happened: the
 * session sheet, and the held-event queue that has to know which items arrived before it can apply
 * the events that name them.
 *
 * Two rules shape the table:
 * - It carries references, not copies. A row here names the table and the row that changed and the
 *   columns that moved; the record itself stays the only source of truth for its values.
 * - It is read with a cursor and a bound. `seq` is the order and the cursor; a reader resumes after
 *   the last seq it saw and asks for at most one page, so a listener that has been away cannot ask
 *   for the whole table.
 *
 * Device-local: this is what changed on THIS device, and a peer keeps its own log. Additive and
 * idempotent; id 424 is inside the block the integration lead reserved for this lane.
 */
export const syncEventsMigration: Migration = {
  id: 424,
  name: 'sync-events',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "sync_events" (
      "seq" INTEGER PRIMARY KEY AUTOINCREMENT,
      "id" TEXT NOT NULL UNIQUE,
      "kind" TEXT NOT NULL,
      "subject_table" TEXT NOT NULL,
      "subject_id" TEXT NOT NULL,
      "changed" TEXT NOT NULL DEFAULT '[]',
      "peer_id" TEXT,
      "hlc" INTEGER NOT NULL,
      "at" INTEGER NOT NULL
    );`)
    ctx.raw.exec(`CREATE INDEX IF NOT EXISTS "sync_events_at_idx" ON "sync_events" ("at");`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "sync_events_subject_idx" ON "sync_events" ("subject_table", "subject_id");`,
    )
  },
}
