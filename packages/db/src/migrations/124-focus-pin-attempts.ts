/**
 * 124, persistent exit-PIN attempt counter (LOK-905).
 *
 * Reserved number: 124. Additive; no existing table is rewritten and nothing
 * reads the new columns until a wrong PIN is entered.
 *
 * The Max Focus exit gate used to keep its failed-attempt counter in a Map
 * inside the web process, so restarting the server handed out five fresh
 * guesses and repeated guessing left no trace. The counter now lives on the
 * session row:
 *
 *   exit_pin_failures      wrong attempts inside the current window
 *   exit_pin_window_start  ISO start of that window
 *
 * A correct PIN clears the count for that session only, and reaching the limit
 * writes one friction row so the log shows the attempts.
 */
import type { Migration } from './runner'

export const focusPinAttemptsMigration: Migration = {
  id: 124,
  name: 'focus-pin-attempts',
  up(ctx) {
    ctx.addColumn('focus_sessions', 'exit_pin_failures', 'INTEGER NOT NULL DEFAULT 0')
    ctx.addColumn('focus_sessions', 'exit_pin_window_start', 'TEXT')
  },
}
