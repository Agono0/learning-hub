import type { Migration } from './runner'

/**
 * 514, exact reading position (spec 18.75 HRS-001 rules 6 and 11, lane L6).
 *
 * `sources.position` is a rounded percent, so on a long text a resume point can be off by hundreds
 * of words. `position_word` is the exact word offset the next chunk starts at. Nullable with no
 * default, so an older device that does not know it still merges and falls back to the percent.
 * Idempotent.
 */
export const sourcePositionWordMigration: Migration = {
  id: 514,
  name: 'source-position-word',
  up(ctx) {
    const cols = ctx.raw.prepare(`PRAGMA table_info("sources")`).all() as Array<{ name: string }>
    if (cols.length === 0) return
    if (!cols.some((c) => c.name === 'position_word')) {
      ctx.raw.exec(`ALTER TABLE "sources" ADD COLUMN "position_word" INTEGER`)
    }
  },
}
