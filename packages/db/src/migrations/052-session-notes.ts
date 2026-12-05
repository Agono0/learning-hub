/**
 * 052, session notes and interruption stats (bundle 5 slice 5k, spec 08
 * files 26 and 29).
 *
 * Two additive parts in one step:
 *  1. `focus_session_records` gains the interruption facts (AMB-2905):
 *     count, total and longest away seconds, a restored flag (AMB-2900
 *     rule 7) and an untracked flag for sessions run with automatic
 *     pausing off (AMB-2906). Old rows read as "none recorded".
 *  2. `focus_session_notes`: notes taken during a session and the optional
 *     end reflection (AMB-2600/2601). `session_id` is null for notes of a
 *     discarded session, which are kept unattached (AMB-2602). Deletes are
 *     tombstones so the 10 second undo is a plain update. There is no
 *     column for analysis of any kind (AMB-2606).
 *
 * Numbering note: 052 is provisional (050 is the workspace slice, 051 is
 * reserved for bundle 9); final numbers follow merge order.
 */
import type { Migration } from './runner'

export const sessionNotesMigration: Migration = {
  id: 52,
  name: 'session-notes',
  up(ctx) {
    ctx.addColumn('focus_session_records', 'interruption_count', 'INTEGER')
    ctx.addColumn('focus_session_records', 'total_away_seconds', 'INTEGER')
    ctx.addColumn('focus_session_records', 'longest_away_seconds', 'INTEGER')
    ctx.addColumn('focus_session_records', 'restored', 'INTEGER NOT NULL DEFAULT 0')
    ctx.addColumn('focus_session_records', 'interruptions_untracked', 'INTEGER NOT NULL DEFAULT 0')
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "focus_session_notes" (
      "id" TEXT PRIMARY KEY,
      "session_id" TEXT,
      "kind" TEXT NOT NULL DEFAULT 'note',
      "body" TEXT NOT NULL,
      "offset_seconds" INTEGER NOT NULL DEFAULT 0,
      "in_break" INTEGER NOT NULL DEFAULT 0,
      "subject_kind" TEXT,
      "subject_id" TEXT,
      "subject_label" TEXT,
      "created_at" TEXT NOT NULL,
      "edited_at" TEXT,
      "deleted_at" TEXT
    );`)
    ctx.createIndex('focus_session_notes_session_idx', 'focus_session_notes', ['session_id'])
    ctx.createIndex('focus_session_notes_created_idx', 'focus_session_notes', ['created_at'])
  },
}
