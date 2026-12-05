/**
 * 661, the page shell's change digest (spec 04.39 PGS-500, PGS-503, PGS-505).
 *
 * `page_snapshots.change_counts_json` is what a version changed, counted once when the version was
 * written: blocks added, removed and edited, and properties changed. The count is stored rather than
 * recomputed from the text on every read, which is the rule the digest exists to keep, and a null
 * value is a version written before this column (its numbers read as a floor).
 *
 * `page_change_dismissals` remembers, per person and page, when they dismissed the "since you last
 * viewed" banner. It stores the time and not a boolean, because the banner comes back by itself the
 * moment a newer change lands: nothing has to reset the row.
 *
 * Additive and idempotent. Number 661: the highest on origin/main when this slice started was 628.
 */
import type { Migration } from './runner'

export const pageShellDigestMigration: Migration = {
  id: 661,
  name: 's6d-page-shell',
  up(ctx) {
    ctx.addColumn('page_snapshots', 'change_counts_json', 'TEXT')
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_change_dismissals (
        page_id TEXT NOT NULL REFERENCES workspace_pages(id),
        principal_id TEXT NOT NULL,
        dismissed_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (page_id, principal_id)
      );
    `)
  },
}
