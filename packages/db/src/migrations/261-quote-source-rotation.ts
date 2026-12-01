import type { Migration } from './runner'

/**
 * 261, quote source and rotation (spec 34, QTS-603). Two columns on `quotes`:
 * `source` (free text, nullable, at most 200 characters enforced by the routes) and
 * `rotation` (daily | weekly | manual, defaulting to 'daily' so every existing quote keeps
 * today's behaviour). Backward compatible: no data rewrite, and a null source means
 * "unknown", which the UI shows as nothing rather than a guess.
 */
export const quoteSourceRotationMigration: Migration = {
  id: 261,
  name: 'quote-source-rotation',
  up(ctx) {
    const cols = ctx.raw.prepare('PRAGMA table_info(quotes)').all() as { name: string }[]
    const names = new Set(cols.map((c) => c.name))
    if (!names.has('source')) ctx.raw.exec('ALTER TABLE quotes ADD COLUMN source TEXT;')
    if (!names.has('rotation')) {
      ctx.raw.exec("ALTER TABLE quotes ADD COLUMN rotation TEXT NOT NULL DEFAULT 'daily';")
    }
  },
}
