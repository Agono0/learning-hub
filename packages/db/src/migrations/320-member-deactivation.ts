import type { Migration } from './runner'

/**
 * 320, member deactivation (spec 15.55, DAC-001). Three nullable columns on `workspace_members`:
 * when a member was deactivated, by whom, and the optional stated reason. A deactivated member has
 * state `suspended` and `deactivated_at` set; every existing row keeps null, so nothing changes for
 * anyone until an owner deactivates a member. Backward compatible, no data rewrite.
 */
export const memberDeactivationMigration: Migration = {
  id: 320,
  name: 'member-deactivation',
  up(ctx) {
    const cols = ctx.raw.prepare('PRAGMA table_info(workspace_members)').all() as { name: string }[]
    const names = new Set(cols.map((c) => c.name))
    for (const col of ['deactivated_at', 'deactivated_by', 'deactivation_reason']) {
      if (!names.has(col)) ctx.raw.exec(`ALTER TABLE workspace_members ADD COLUMN ${col} TEXT;`)
    }
  },
}
