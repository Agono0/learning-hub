import type { Migration } from './runner'

/**
 * 689, the size cap on one page's history (VRS-007 rule 1, section 6 slice S6-X). A nullable column
 * on `note_system_settings`: null reads the core default (5 MB per page); a number is the cap the
 * workspace chose, 1 MB to 100 MB. Additive and idempotent, device-local like the other history
 * settings.
 */
export const historyCapMigration: Migration = {
  id: 689,
  name: 'history-cap',
  up(ctx) {
    try {
      ctx.raw.exec('ALTER TABLE note_system_settings ADD COLUMN history_cap_bytes INTEGER')
    } catch {
      // Already there: a database built from schema.ts has the column, and this must re-apply.
    }
  },
}
