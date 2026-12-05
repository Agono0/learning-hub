import type { Migration } from './runner'

/**
 * 259, journal reflections (spec 33, JRA-602). One table: the answers a learner writes under the
 * three weekly reflection prompts, keyed by week and prompt position. The prompt text is copied
 * into the row, so a later catalog edit never moves an answer under a different question.
 *
 * Numbering note: 259 is the first of the range reserved for this lane (259 to 264) by the
 * integration lead's ownership map. The shared registry (`./index.ts`) is not edited by this
 * PR; whoever owns the registry adds the entry. Fresh databases get the table from `schema.ts`
 * through the runtime DDL either way.
 * Nothing existing is modified and the step is idempotent.
 */
export const journalReflectionsMigration: Migration = {
  id: 259,
  name: 'journal-reflections',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS journal_reflections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        week_start TEXT NOT NULL,
        prompt_index INTEGER NOT NULL,
        prompt_text TEXT NOT NULL,
        answer TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `)
    ctx.raw.exec(`
      CREATE UNIQUE INDEX IF NOT EXISTS journal_reflections_week_prompt_idx
        ON journal_reflections (week_start, prompt_index);
    `)
  },
}
