import type { Migration } from './runner'

/**
 * The glossary's terms (spec 18.57, TXM-001 to TXM-008): one row per term in a workspace, keyed by
 * the id the core derives from the document and the folded spelling, so the same term added twice
 * from the same place is one term and a second add never overwrites a definition. The definition,
 * the tags, the anchor in the document and the two-way links are the reader's own words; nothing
 * here is generated. Additive and idempotent.
 */
export const termsMigration: Migration = {
  id: 554,
  name: 'terms',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS terms (
        workspace_id TEXT NOT NULL,
        id TEXT NOT NULL,
        document_id TEXT,
        course_id TEXT,
        term TEXT NOT NULL,
        definition TEXT NOT NULL DEFAULT '',
        tags TEXT NOT NULL DEFAULT '[]',
        anchor TEXT,
        links TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (workspace_id, id)
      );
      CREATE INDEX IF NOT EXISTS terms_workspace_idx ON terms (workspace_id, updated_at);
      CREATE INDEX IF NOT EXISTS terms_document_idx ON terms (workspace_id, document_id);
      CREATE INDEX IF NOT EXISTS terms_course_idx ON terms (workspace_id, course_id);
    `)
  },
}
