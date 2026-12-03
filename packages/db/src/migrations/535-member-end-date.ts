import type { Migration } from './runner'

/**
 * 535, a member's access can end on a date (MXP-001, spec 15.107).
 *
 *   workspace_members.ends_at  the calendar day the membership lapses, `YYYY-MM-DD`, or null when
 *                              access does not end by date.
 *
 * Additive and nullable: a member that never gets an end date reads null, and every existing row
 * keeps behaving exactly as it did. The decision rules (owner only, future date, last owner
 * refused) live in core, not here.
 */
export const memberEndDateMigration: Migration = {
  id: 535,
  name: 'member-end-date',
  up(ctx) {
    ctx.addColumn('workspace_members', 'ends_at', 'TEXT')
  },
}
