/**
 * 053, session history facts (bundle 5 slice 5l, spec 08 file 42).
 *
 * `focus_session_records` gains the scene name (AMB-4000 rule 5: copied by
 * name so a pack update never rewrites history) and the ended-early flag
 * (rule 1). Both are additive and nullable/defaulted: old rows read as no
 * scene and not flagged. Scene version is not recorded yet because the
 * session draft does not carry one.
 *
 * Numbering note: 053 is provisional (052 is #257); final numbers follow
 * merge order.
 */
import type { Migration } from './runner'

export const sessionHistoryMigration: Migration = {
  id: 53,
  name: 'session-history',
  up(ctx) {
    ctx.addColumn('focus_session_records', 'scene_name', 'TEXT')
    ctx.addColumn('focus_session_records', 'ended_early', 'INTEGER NOT NULL DEFAULT 0')
    ctx.createIndex('focus_session_records_scene_idx', 'focus_session_records', ['scene_name'])
  },
}
