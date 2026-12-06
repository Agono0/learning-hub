import type { Migration } from './runner'

/**
 * 733, when the creator confirmed rights on a template release (spec 49, VTB-430 rule 4).
 *
 * One nullable integer on `template_releases`: the time the creator confirmed they own the content
 * and that no personal data is in it. A release saved before this migration, or never published,
 * keeps null. The value is set once and never changed, like the rest of the release row.
 *
 * Additive and idempotent. A database built from `schema.ts` already has the column.
 */
export const templateRightsConfirmedMigration: Migration = {
  id: 733,
  name: 'template-rights-confirmed',
  up(ctx) {
    ctx.addColumn('template_releases', 'rights_confirmed_at', 'INTEGER')
  },
}
