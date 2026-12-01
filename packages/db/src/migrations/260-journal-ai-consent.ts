import type { Migration } from './runner'

/**
 * 260, journal AI consent (spec 33, JRA-502). One table: the per-install switch that
 * says whether the text of a journal entry may be sent to the configured AI provider.
 * No row means off, so an existing install never starts sending anything on upgrade.
 * Nothing existing is modified and the step is idempotent.
 */
export const journalAiConsentMigration: Migration = {
  id: 260,
  name: 'journal-ai-consent',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS journal_ai_consent (
        id TEXT PRIMARY KEY DEFAULT 'default',
        journal_text INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );
    `)
  },
}
