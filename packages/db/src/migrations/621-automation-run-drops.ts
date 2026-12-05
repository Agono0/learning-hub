/**
 * 621, automation run drops (AUE-009 rules 5 to 7, spec 14.5).
 *
 * One row per run the plan's monthly quota refused. A drop is deliberately NOT a run: the quota's
 * usage is the run table's row count (rule 8), so a refused run that wrote a run row would count
 * itself, and the count would climb by exactly the thing it exists to stop.
 *
 * The row carries the workspace, the period it belongs to, the rule, the run key and the stated
 * reason, which buys two things a transient outcome cannot: the owner can see what was dropped and
 * why, and "tell the owner once per period" is a query over these rows rather than a flag someone
 * has to remember to set. `code` says whether the cap was reached or could not be read. The run key
 * is unique so one event dispatched twice is one dropped run. Additive and idempotent.
 */
import type { Migration } from './runner'

export const automationRunDropsMigration: Migration = {
  id: 621,
  name: 'automation-run-drops',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS automation_run_drops (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL,
        rule_id TEXT NOT NULL,
        run_key TEXT NOT NULL,
        period_start TEXT NOT NULL,
        reason TEXT NOT NULL,
        code TEXT NOT NULL DEFAULT 'over_cap',
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS automation_run_drops_workspace_idx
        ON automation_run_drops (workspace_id, period_start);
      CREATE UNIQUE INDEX IF NOT EXISTS automation_run_drops_key_idx
        ON automation_run_drops (run_key);
    `)
  },
}
