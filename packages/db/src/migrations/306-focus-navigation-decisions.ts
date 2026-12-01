import type { Migration } from './runner'

/**
 * 306, navigation decisions taken outside the extension worker (lane A6, spec 37).
 *
 * The extension records the attempts it blocks as friction rows. A decision the
 * web app or the native shell makes - the block list answering for a link the
 * user opened in the app - had nowhere to go, so it could not be audited or
 * explained afterwards. This table is that record: append-only, one row per
 * decision, with the reason code the blocked page showed.
 *
 * Append-only is enforced by the repo (insert and read only), matching the
 * project's rule that event tables are never updated or deleted. Additive and
 * idempotent.
 */
export const focusNavigationDecisionsMigration: Migration = {
  id: 306,
  name: 'focus-navigation-decisions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "focus_navigation_decisions" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "host" TEXT NOT NULL,
      "outcome" TEXT NOT NULL,
      "reason" TEXT NOT NULL,
      "pattern" TEXT,
      "source" TEXT NOT NULL DEFAULT 'web',
      "decided_at" TEXT NOT NULL
    );`)
    ctx.createIndex('focus_navigation_decisions_time_idx', 'focus_navigation_decisions', [
      'decided_at',
    ])
  },
}
