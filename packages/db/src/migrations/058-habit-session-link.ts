/**
 * 058, habit link on session records (bundle 5, spec 08 file 33, AMB-401
 * rule 5 and AMB-405).
 *
 * `focus_session_records` gains the id of the habit a session was started
 * from. Additive and nullable: old rows read as "no habit". The link is by
 * id, so renaming a habit keeps its past time. It is never a name.
 */
import type { Migration } from './runner'

export const habitSessionLinkMigration: Migration = {
  id: 58,
  name: 'habit-session-link',
  up(ctx) {
    ctx.addColumn('focus_session_records', 'habit_id', 'INTEGER')
    ctx.createIndex('focus_session_records_habit_idx', 'focus_session_records', ['habit_id'])
  },
}
