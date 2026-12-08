import { sqliteTable as table, index, integer, text } from 'drizzle-orm/sqlite-core'

/**
 * A running session offered to the person's other device (spec 08 file 29, AMB-2902, F22).
 *
 * The payload is `MovedSession` in `packages/core/src/focus/resume/device-move.ts` and nothing here
 * widens it: `elapsedSeconds`, `subject`, `breakIntervalMin`, `breakLengthMin`, `plannedMinutes`.
 * What never travels is
 * that module's `LOCAL_TO_DEVICE` - a scene, a sound, a volume - and notes, which
 * `notesFollowSession()` keeps on the device that wrote them. So there is no scene column, no sound
 * column and no note column, and adding one would be a second contract rather than a new field.
 *
 * Keyed on the **actor**, not on a workspace: a session belongs to the person, and both devices in a
 * move are that person's. A move is therefore not a workspace fact and carries no `workspace_id`.
 *
 * No expiry column and no TTL. `MOVE_WINDOW_SECONDS` is the delivery bound - a move shows up within
 * it - not how long the offer stays good: a device that opens the app a while later still finds the
 * session where it was left, and the elapsed position says how far it got. What stops a second
 * device from taking the same move is `claimed_at_ms`, not the clock.
 */
export const focusSessionMoves = table(
  'focus_session_moves',
  {
    id: text('id').primaryKey(),
    /** The person whose session this is; both devices in the move are theirs. */
    actorId: text('actor_id').notNull(),
    elapsedSeconds: integer('elapsed_seconds').notNull(),
    subject: text('subject'),
    breakIntervalMin: integer('break_interval_min').notNull(),
    breakLengthMin: integer('break_length_min'),
    /**
     * The session's own length, because the length is the session: a 25-minute block must not come
     * back as a 50-minute one on the other device. Null only on a row published before the column
     * existed; nothing writes null.
     */
    plannedMinutes: integer('planned_minutes'),
    publishedAtMs: integer('published_at_ms').notNull(),
    /** Set by the device that takes the move. Null means still offered. */
    claimedAtMs: integer('claimed_at_ms'),
  },
  (t) => [index('focus_session_moves_actor_idx').on(t.actorId, t.publishedAtMs)],
)
