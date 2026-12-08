import { sqliteTable as table, index, integer, text } from 'drizzle-orm/sqlite-core'

/**
 * A pairing between two people (spec 08 file 36, AMB-3400 and AMB-3402, F20).
 *
 * The transport is the app's own HTTP API with short polling, decided 2026-12-08 in
 * `docs/roadmap/area-4-focus-sessions-and-notes.md:295`, so this table is the state a poll reads:
 * who invited whom, who has confirmed, whether it is running, and the planned end. The rules that
 * act on it live in `packages/core/src/focus/partner/lifecycle.ts`, and every one of them that
 * another module already states is delegated there rather than restated here.
 *
 * What this table deliberately does not hold, each because a rule refuses it:
 *
 * - **No fourth fact.** `privacy.ts` fixes the frame at `running`, `ended` and `plannedEndMs`, so
 *   nothing a session knows - a subject, a break rhythm, a scene - has a column to land in. A pairing
 *   that starts carrying one has changed the privacy contract, not the schema.
 * - **No `expires_at`.** An invite expires `INVITE_EXPIRY_MINUTES` after it was sent, and that
 *   constant is the one answer; a stored deadline would be a second answer that drifts the day the
 *   constant moves. The row keeps `invited_at_ms` and the reader computes.
 * - **No directory, no room, no channel.** A pairing is two people and a session boundary, so there
 *   is no third row to join and no listing of pairings beyond the two people's own.
 * - **No reason and no history.** An early end shows one neutral line and leaves nothing behind, so
 *   `ended_at_ms` is the whole record of an end.
 *
 * `status` is the state machine and the only one: `invited` (waiting for the second person),
 * `running` (both confirmed, the start instant is named), `ended`, and `expired` (nobody answered in
 * time). An expired row is marked rather than deleted, because "they did not answer" is something the
 * surface may say and a deleted row cannot.
 */
export const focusPairings = table(
  'focus_pairings',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    /** Rule 1: the invite is created by one person and names one member of the same workspace. */
    invitedBy: text('invited_by').notNull(),
    invited: text('invited').notNull(),
    /** Who has confirmed, as a JSON array in the order they did. Both, before anything starts. */
    confirmed: text('confirmed').notNull().default('[]'),
    /** `invited`, `running`, `ended` or `expired`. */
    status: text('status').notNull().default('invited'),
    invitedAtMs: integer('invited_at_ms').notNull(),
    /** The shared start instant the server named on the second confirm; null until then. */
    startsAtMs: integer('starts_at_ms'),
    /** The planned end, recorded once running. A pairing never changes a person's own length. */
    plannedEndMs: integer('planned_end_ms').notNull().default(0),
    endedAtMs: integer('ended_at_ms'),
  },
  (t) => [
    /** The invite waiting for one person, and the pairing they are in. */
    index('focus_pairings_invited_idx').on(t.invited, t.status),
    index('focus_pairings_invited_by_idx').on(t.invitedBy, t.status),
    /** The workspace's own rows, for the sweeper that expires unanswered invites. */
    index('focus_pairings_workspace_idx').on(t.workspaceId, t.status, t.invitedAtMs),
  ],
)
