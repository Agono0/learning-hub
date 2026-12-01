/**
 * 486, the zone a review was recorded in (lane 11b, spec 10.103 TZX-001.6).
 *
 * A later audit of "which day was this review on" must be answerable as recorded, not reconstructed
 * from wherever the learner happens to be when someone asks. Null means the row predates the column
 * and its day was whatever the reader's zone said at the time. Additive, guarded, idempotent.
 */
import type { Migration } from './runner'

export const revlogZoneMigration: Migration = {
  id: 486,
  name: 'revlog-zone',
  up(ctx) {
    const table = ctx.raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'revlog'`)
      .get() as { name?: string } | undefined
    if (!table) return
    const cols = ctx.raw.prepare(`PRAGMA table_info("revlog")`).all() as Array<{ name: string }>
    if (!cols.some((column) => column.name === 'zone_offset_minutes')) {
      ctx.raw.exec(`ALTER TABLE "revlog" ADD COLUMN "zone_offset_minutes" integer`)
    }
  },
}
