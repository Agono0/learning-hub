import type { Migration } from './runner'

/**
 * 328, auto tag marks on captures (lane L6, spec 17 file 25, RLS-003 rules 3 and 4).
 *
 * `auto_tags` lists which of a capture's tags were added by a pattern (they show marked auto).
 * `removed_tags` lists tags the person removed from that capture, so a pattern never adds them
 * back. Both are JSON text arrays, nullable with a NULL default: `quick_captures` is a synced
 * table, and a merge from an older device's row binds NULL for a column it does not carry.
 */
export const quickCapturesAutoTagsMigration: Migration = {
  id: 328,
  name: 'quick-captures-auto-tags',
  up(ctx) {
    ctx.addColumn('quick_captures', 'auto_tags', 'TEXT')
    ctx.addColumn('quick_captures', 'removed_tags', 'TEXT')
  },
}
