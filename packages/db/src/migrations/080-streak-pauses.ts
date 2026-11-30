/**
 * 080, streak pauses (spec 13 CAL-005, PR L3 B).
 *
 * One row per pause. A pause covers whole day keys, inclusive, in the user's
 * named zone. `habit_id` is null for a pause that covers every streak.
 * The rules (no retroactive pause, 60 day cap, 24 pause cap, no overlap) live
 * in core `time-prefs/pause.ts`; this table only stores the result.
 * Additive. Soft deleted with `deleted_at` so an ended pause stays in history.
 * Device-local (sync.ts SKIP_TABLES) for now; see docs/settings-calendar-appearance.md.
 */
import type { Migration } from './runner'

export const streakPausesMigration: Migration = {
  id: 80,
  name: 'streak-pauses',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "streak_pauses" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "habit_id" INTEGER,
      "start_date" TEXT NOT NULL,
      "end_date" TEXT NOT NULL,
      "created_date" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL,
      "deleted_at" INTEGER
    );`)
    ctx.createIndex('streak_pauses_range_idx', 'streak_pauses', [
      'deleted_at',
      'start_date',
      'end_date',
    ])
  },
}
