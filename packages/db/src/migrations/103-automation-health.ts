/**
 * 103, automation health (lane L7, spec 14.108 and 14.119).
 *
 *   automation_rules.streak_reset_at  when a person last re-armed the rule. Failed runs from
 *                                     before this moment no longer count toward its streak,
 *                                     so one click on "turn back on" starts the count at zero
 *                                     (AFN-002 rule 3).
 *   automation_notices                one notice per failing streak, kind and rule. The
 *                                     unique index on (rule_id, kind, streak_key) is the
 *                                     once-per-streak guarantee (AFN-001 rule 1).
 *
 * Additive, idempotent and device-local (sync.ts SKIP_TABLES).
 */
import type { Migration } from './runner'

export const automationHealthMigration: Migration = {
  id: 103,
  name: 'automation-health',
  up(ctx) {
    ctx.addColumn('automation_rules', 'streak_reset_at', 'INTEGER')
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "automation_notices" (
      "id" TEXT PRIMARY KEY,
      "rule_id" TEXT NOT NULL,
      "workspace_id" TEXT NOT NULL,
      "owner_id" TEXT NOT NULL,
      "kind" TEXT NOT NULL,
      "streak_key" TEXT NOT NULL,
      "error_class" TEXT NOT NULL,
      "action_type" TEXT NOT NULL,
      "failures" INTEGER NOT NULL,
      "created_at" INTEGER NOT NULL,
      "dismissed_at" INTEGER
    );`)
    ctx.createIndex(
      'automation_notices_streak_idx',
      'automation_notices',
      ['rule_id', 'kind', 'streak_key'],
      {
        unique: true,
      },
    )
    ctx.createIndex('automation_notices_owner_idx', 'automation_notices', [
      'owner_id',
      'dismissed_at',
    ])
  },
}
