import type { Migration } from './runner'

/**
 * 119, agenda skips (spec 35, AGD-114). Slot 119 is reserved for the agenda lane. One small
 * device-local table: the row kinds a learner skipped for one agenda day. It is listed in sync.ts
 * SKIP_TABLES and the outbound strip list in cloud-sync.ts, like the other presentation state.
 * Nothing existing is modified and the step is idempotent.
 */
export const agendaSkipsMigration: Migration = {
  id: 119,
  name: 'agenda-skips',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS agenda_skips (day_key TEXT NOT NULL, kind TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (day_key, kind));
    `)
  },
}
