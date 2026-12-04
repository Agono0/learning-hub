import type { Migration } from './runner'

/**
 * Operator console actions (spec 15.13 SUP-003 to SUP-005, spec 27.18 ENC-178).
 *
 * One row per attempt, whether it ran or was refused: the actor, the target workspace, the action's
 * catalogue name, the reason and the time, plus the scalar parameters the console allowed. There is
 * no column that can hold a secret value - the rule is `@learning-hub/core/operator/console`, which
 * refuses a parameter whose name looks like one, and the table has nowhere to put it either.
 *
 * Number 674, assigned to section 6 slice F. Additive and idempotent.
 */
export const operatorActionsMigration: Migration = {
  id: 674,
  name: 'operator-actions',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS operator_actions (
        id TEXT PRIMARY KEY,
        actor TEXT NOT NULL,
        target TEXT NOT NULL,
        action TEXT NOT NULL,
        reason TEXT NOT NULL,
        allowed INTEGER NOT NULL,
        params TEXT NOT NULL DEFAULT '{}',
        at INTEGER NOT NULL
      );
    `)
    ctx.createIndex('operator_actions_at_idx', 'operator_actions', ['at'])
    ctx.createIndex('operator_actions_target_idx', 'operator_actions', ['target', 'at'])
  },
}
