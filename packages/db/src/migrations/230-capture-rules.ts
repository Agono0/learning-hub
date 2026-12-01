import type { Migration } from './runner'

/**
 * 230, inbox rules (lane L6, spec 17 file 25, RLS-001 and RLS-002; the spec's migration `073` was
 * a placeholder, the integrator's L6 allocation is 229-234).
 *
 * Three parts, all additive and idempotent:
 * - `capture_rules`: one rule per row, unique on `rule_key` (the sync natural key
 *   `rule:<ruleKey>`, registered by the integrator), `position` is the run order. Deletes are
 *   tombstones (`deleted_at`, partial unique index) so sync propagates them; a hard delete would
 *   be indistinguishable from a row that never existed.
 * - `capture_rule_log`: the device-local application audit with the before-state per touched
 *   field, so undo restores exactly one rule's last run. The integrator adds it to the sync SKIP
 *   list (a remote device's undo history makes no sense locally).
 * - `quick_captures` gains `pinned` and `course`, the two fields the `pin` and `file-to-course`
 *   actions set. `add-tag` writes the existing `tags` json, so it needs no column.
 */
export const captureRulesMigration: Migration = {
  id: 230,
  name: 'capture-rules',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "capture_rules" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "rule_key" TEXT NOT NULL,
      "condition_type" TEXT NOT NULL,
      "condition_value" TEXT NOT NULL,
      "action_type" TEXT NOT NULL,
      "action_value" TEXT NOT NULL DEFAULT '',
      "enabled" INTEGER NOT NULL DEFAULT 1,
      "position" INTEGER NOT NULL DEFAULT 0,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.raw.exec(
      // ensureSchema's index DDL comes from the drizzle schema and ignores a partial index's
      // WHERE clause, so a full unique index of this name may already exist. Drop it first; the
      // partial index below then always wins.
      `DROP INDEX IF EXISTS "capture_rules_rule_key_uq";`,
    )
    ctx.raw.exec(
      // Partial: only live rows hold the key, so a tombstoned rule's key can be recreated.
      `CREATE UNIQUE INDEX IF NOT EXISTS "capture_rules_rule_key_uq" ON "capture_rules" ("rule_key") WHERE "deleted_at" IS NULL;`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "capture_rule_log" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "capture_id" INTEGER NOT NULL,
      "rule_key" TEXT NOT NULL,
      "action_type" TEXT NOT NULL,
      "action_value" TEXT NOT NULL DEFAULT '',
      "tags_before" TEXT,
      "course_before" TEXT,
      "pinned_before" INTEGER,
      "applied_at" TEXT NOT NULL,
      "run_id" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "capture_rule_log_capture_idx" ON "capture_rule_log" ("capture_id");`,
    )
    // Nullable with DEFAULT 0 on purpose (same reason as 057's triage_state): the generic sync merge
    // binds NULL for a column an older device's row does not carry, and NOT NULL would fail it.
    ctx.addColumn('quick_captures', 'pinned', 'INTEGER DEFAULT 0')
    ctx.addColumn('quick_captures', 'course', 'TEXT')
  },
}
