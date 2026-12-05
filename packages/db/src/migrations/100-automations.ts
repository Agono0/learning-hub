/**
 * 100, automations (lane L7, spec 14.5).
 *
 *   automation_rules  one rule: a trigger, conditions and ordered actions, owned by a person.
 *   automation_runs   one run of a rule. `run_key` is unique so a replayed event never runs
 *                     twice (AUE-003 rule 2); `next_attempt_at` drives transient retries.
 *
 * Additive and device-local (sync.ts SKIP_TABLES). Idempotent.
 */
import type { Migration } from './runner'

export const automationsMigration: Migration = {
  id: 100,
  name: 'automations',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "automation_rules" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "owner_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "description" TEXT NOT NULL DEFAULT '',
      "enabled" INTEGER NOT NULL,
      "paused_reason" TEXT,
      "auto_pause" INTEGER NOT NULL DEFAULT 1,
      "trigger_kind" TEXT NOT NULL,
      "trigger_event" TEXT NOT NULL DEFAULT '',
      "trigger" TEXT NOT NULL,
      "conditions" TEXT NOT NULL,
      "actions" TEXT NOT NULL,
      "last_slot_at" INTEGER,
      "created_at" INTEGER NOT NULL,
      "updated_at" INTEGER NOT NULL,
      "deleted_at" INTEGER
    );`)
    ctx.createIndex('automation_rules_workspace_idx', 'automation_rules', [
      'workspace_id',
      'deleted_at',
    ])
    ctx.createIndex('automation_rules_trigger_idx', 'automation_rules', [
      'trigger_kind',
      'trigger_event',
      'enabled',
    ])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "automation_runs" (
      "id" TEXT PRIMARY KEY,
      "rule_id" TEXT NOT NULL REFERENCES "automation_rules"("id"),
      "workspace_id" TEXT NOT NULL,
      "run_key" TEXT NOT NULL,
      "source_id" TEXT NOT NULL,
      "status" TEXT NOT NULL,
      "depth" INTEGER NOT NULL DEFAULT 0,
      "attempt" INTEGER NOT NULL DEFAULT 1,
      "next_attempt_at" INTEGER,
      "steps" TEXT NOT NULL,
      "plan" TEXT NOT NULL DEFAULT '[]',
      "error" TEXT,
      "started_at" INTEGER NOT NULL,
      "finished_at" INTEGER
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "automation_runs_key_idx" ON "automation_runs" ("run_key");`,
    )
    ctx.createIndex('automation_runs_rule_idx', 'automation_runs', ['rule_id', 'started_at'])
    ctx.createIndex('automation_runs_retry_idx', 'automation_runs', ['status', 'next_attempt_at'])
  },
}
