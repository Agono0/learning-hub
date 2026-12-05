import type { Migration } from './runner'

/**
 * Slot 057 is provisional: numbers follow merge order, so take the next free number on main at landing.
 *
 * Capture inbox triage (ITG-002, 004, 005). Additive columns on the existing synced `quick_captures`
 * table, no new table. `triage_state`: 0 new, 1 accepted, 2 deferred, 3 discarded.
 *  - `deferred_until` (YYYY-MM-DD) is set only while the state is 2.
 *  - `accepted_at` / `accepted_ref` (`note:<id>` or `card:<id>`) are set together when the state becomes 1.
 *  - `discarded_at` is set while the state is 3.
 *
 * `triage_state` is nullable with DEFAULT 0 on purpose: the generic sync merge binds NULL for a column an older
 * device's row does not carry, and NOT NULL would fail that whole merge. NULL reads as 0 (new). The other four
 * columns are nullable too.
 *
 * Backfill, only on the run that adds `triage_state`: rows already marked `processed` become state 1 with
 * a NULL `accepted_ref` (the destination was never recorded). Rows with `processed = 0` stay 0. A second
 * run adds nothing and touches no row. The legacy `processed` column is kept and stays in step with the
 * state (see repos/capture-inbox.ts), so the HUD capture API keeps its behavior.
 */
export const captureTriageMigration: Migration = {
  id: 57,
  name: 'capture-triage',
  up(ctx) {
    const added = ctx.addColumn('quick_captures', 'triage_state', 'INTEGER DEFAULT 0')
    ctx.addColumn('quick_captures', 'deferred_until', 'TEXT')
    ctx.addColumn('quick_captures', 'accepted_at', 'TEXT')
    ctx.addColumn('quick_captures', 'accepted_ref', 'TEXT')
    ctx.addColumn('quick_captures', 'discarded_at', 'TEXT')
    if (added) ctx.raw.exec('UPDATE quick_captures SET triage_state = 1 WHERE processed = 1;')
  },
}
