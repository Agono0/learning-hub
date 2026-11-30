import type { Migration } from './runner'

/**
 * Cross domain synthesis dismissals (spec 05 KNW-207 rule 4). A dismissed pair stays quiet for 90
 * days, so the row stores when it was dismissed and the window is applied on read. The pair is
 * stored in id order, so one pair is one row whichever side it was dismissed from. Additive.
 */
export const synthesisDismissalsMigration: Migration = {
  id: 162,
  name: 'synthesis-dismissals',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS synthesis_dismissals (
        workspace_id TEXT NOT NULL,
        from_page_id TEXT NOT NULL,
        to_page_id TEXT NOT NULL,
        dismissed_at INTEGER NOT NULL,
        PRIMARY KEY (workspace_id, from_page_id, to_page_id)
      );
    `)
  },
}
