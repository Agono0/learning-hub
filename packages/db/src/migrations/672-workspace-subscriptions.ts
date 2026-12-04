import type { Migration } from './runner'

/**
 * 672, the workspace subscription row (SUB-1, spec 15.61 to 15.63, 15.76, 15.93).
 *
 * One row per workspace holding the period end, the renewal date, the trial window and the pause
 * date, so the eight billing modules that had nothing to read have one source
 * (`packages/core/src/billing/subscription-row.ts`). Additive and idempotent: `CREATE TABLE IF NOT
 * EXISTS` plus the unique index, so a database created from `schema.ts` by drizzle-kit or by the
 * native worker's runtime DDL already has it and this step changes nothing.
 *
 * No price, discount, meter or provider column (PLN-005): the row carries the period, not the money.
 */
export const workspaceSubscriptionsMigration: Migration = {
  id: 672,
  name: 'workspace-subscriptions',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS workspace_subscriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        workspace_id TEXT NOT NULL DEFAULT 'local',
        plan_id TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'active',
        billing_period TEXT NOT NULL DEFAULT 'monthly',
        period_start TEXT NOT NULL,
        period_end TEXT NOT NULL,
        renewal_at TEXT,
        trial_started_at TEXT,
        trial_ends_at TEXT,
        trial_reminders_sent TEXT NOT NULL DEFAULT '[]',
        cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
        cancelled_at TEXT,
        cancel_reason TEXT,
        pause_until TEXT,
        paused_at TEXT,
        resume_noticed_at TEXT,
        last_reminded_for TEXT,
        seats INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS workspace_subscriptions_workspace_uq
        ON workspace_subscriptions (workspace_id);
    `)
  },
}
