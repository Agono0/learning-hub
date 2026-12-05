/**
 * 224, automation run kind (lane L7, spec 14.124 ARH-001 rule 3).
 *
 * A run made by a one-time backfill is named as such in the run history: a hundred sends
 * that read as live triggers would falsify the log. `kind` is 'live' for every run so far
 * and 'backfill' for runs the backfill path claims. Additive, device-local, idempotent.
 */
import type { Migration } from './runner'

export const automationRunKindMigration: Migration = {
  id: 224,
  name: 'automation-run-kind',
  up(ctx) {
    ctx.addColumn('automation_runs', 'kind', "TEXT NOT NULL DEFAULT 'live'")
  },
}
