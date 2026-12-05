import type { Migration } from './runner'

/**
 * 513, highlight shown day and snooze (spec 18.75 HRS-002 rules 10 and 14, lane L6).
 *
 * `last_shown_on` is the UTC day a highlight was last shown in the daily list, so it is not offered
 * again that day. `snoozed_until` is the UTC day a snooze ends. Both are nullable text dates with no
 * default, so an older device that does not know them still merges. Idempotent.
 */
export const highlightShownSnoozeMigration: Migration = {
  id: 513,
  name: 'highlight-shown-snooze',
  up(ctx) {
    const cols = ctx.raw.prepare(`PRAGMA table_info("highlights")`).all() as Array<{ name: string }>
    // A database that never had the table (a hand-built test one) has nothing to alter.
    if (cols.length === 0) return
    const has = (n: string) => cols.some((c) => c.name === n)
    if (!has('last_shown_on'))
      ctx.raw.exec(`ALTER TABLE "highlights" ADD COLUMN "last_shown_on" TEXT`)
    if (!has('snoozed_until'))
      ctx.raw.exec(`ALTER TABLE "highlights" ADD COLUMN "snoozed_until" TEXT`)
  },
}
