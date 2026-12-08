import type { Migration, MigrationContext } from './runner'

/**
 * 815, the session's own length travels with it (spec 08 file 29, AMB-2902, F22). Number allocated in
 * `docs/migrations/reserved.md`; 814 was taken by the streaks lane's `learner_id` while this was open.
 *
 * `focus_session_moves` carried the position, the subject and the break rhythm and no length, so the
 * receiving device had to apply its own draft length: a 25-minute block continued on a device set to
 * 50 came back as a 50-minute session, and one continued on a device set to 15 ended early. The
 * length is the session - the scene, the sound and the volume stay behind because they are the room,
 * and notes stay behind because they were written where they were written - so it belongs in the
 * frame, and this is the column that carries it.
 *
 * Nullable, and the null means exactly one thing: the row was published before this column existed.
 * Nothing writes null, because `publishMove` always has the length from the frame, so the receiving
 * device reads null as "no length recorded" and falls back to its own draft length for that one stale
 * row rather than inventing a number for it.
 *
 * Additive and idempotent by shape: the column is added only when it is missing.
 */
const MIGRATION = 'focus-session-moves-planned-minutes'

export const focusSessionMovesPlannedMinutesMigration: Migration = {
  id: 815,
  name: MIGRATION,
  up(ctx: MigrationContext) {
    if (!ctx.hasTable('focus_session_moves')) return
    ctx.addColumn('focus_session_moves', 'planned_minutes', 'INTEGER')
  },
}
