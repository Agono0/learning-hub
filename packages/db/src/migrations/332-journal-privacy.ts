import type { Migration } from './runner'

/**
 * 332, journal privacy (spec 33.05 JRA-503, JRN-002 rule 1).
 *
 * A one-row settings table. `search_enabled` is 0 until the person turns it on: while it is 0 journal text is
 * left out of global search, the on-device embedding index and the MCP journal search. `notice_seen` records
 * that the one-line notice about this was shown on the search page. The row is created on first read, so an
 * existing install starts with search OFF; that is a deliberate change of behaviour, stated in the release
 * notes and in the settings text.
 *
 * Device-local (on the sync skip list): it is a privacy choice made on THIS device. Additive and idempotent.
 */
export const journalPrivacyMigration: Migration = {
  id: 332,
  name: 'journal-privacy',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "journal_privacy" (
      "id" INTEGER PRIMARY KEY NOT NULL CHECK ("id" = 1),
      "search_enabled" INTEGER NOT NULL DEFAULT 0,
      "notice_seen" INTEGER NOT NULL DEFAULT 0,
      "updated_at" TEXT NOT NULL
    );`)
  },
}
