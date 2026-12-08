import type { Migration } from './runner'

/**
 * 764 (allocated in docs/migrations/reserved.md), the id a commute POST carries so a resend is
 * recognised (#2953, defect 4). Main holds 750 for `intake-owner`, so this takes the next free
 * number above main's 762.
 *
 * The commute route answers success after it has committed the reviews, so a client whose response
 * is lost resends a round that already landed and every card in it is graded twice. The payload had
 * no id and nothing downstream could tell a resend from a new round. One nullable column and a
 * unique index: the route claims the id before it grades, and a second claim of the same id is
 * refused by the index.
 *
 * No backfill: rows from before this column have NULL, and SQLite lets any number of NULLs share a
 * unique index, so they and every request that sends no id are untouched. Additive and idempotent
 * (`addColumn` and `createIndex` check first).
 */
export const commuteRequestIdMigration: Migration = {
  id: 764,
  name: 'commute-request-id',
  up(ctx) {
    ctx.addColumn('circadian_audio_sessions', 'request_id', 'TEXT')
    ctx.createIndex(
      'circadian_audio_sessions_request_uq',
      'circadian_audio_sessions',
      ['request_id'],
      { unique: true },
    )
  },
}
