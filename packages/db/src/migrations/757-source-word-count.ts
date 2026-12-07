import { countWords } from '@learning-hub/core/word-count'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import type { Migration, MigrationContext } from './runner'

/**
 * The stored length of a reading source's body (#5806). Number 757, the next free number above main's
 * 756, recorded in `docs/migrations/reserved.md`.
 *
 * The studio's shelf needs one number per document - how long it is - and until now got it by asking
 * for the whole library with every body attached and counting in the client. The count is cheap once
 * the text is in hand and expensive to ship, so it is stored beside the text and kept current where
 * the text is written (`createSource`, and `updateSource` when the body is patched).
 *
 * Additive and idempotent: `addColumn` does nothing on a database built from `schema.ts`, and the
 * backfill only touches rows whose `word_count` is still null, so a second open of the same database
 * recounts nothing. A database with no `sources` table passes.
 *
 * The count uses the same `countWords` the app uses, so a row's stored length and a length computed
 * from the same text cannot disagree.
 */
export const sourceWordCountMigration: Migration = {
  id: 757,
  name: 'source-word-count',
  up(ctx) {
    if (!ctx.hasTable('sources')) return
    ctx.addColumn('sources', 'word_count', 'INTEGER')
    if (!ctx.hasColumn('sources', 'content')) return
    const rows = ctx.raw
      .prepare('SELECT id, content FROM sources WHERE word_count IS NULL')
      .all() as { id: number; content: string | null }[]
    if (rows.length === 0) return
    const update = ctx.raw.prepare('UPDATE sources SET word_count = ? WHERE id = ?')
    for (const row of rows) update.run(countWords(row.content ?? ''), row.id)
  },
  /**
   * REL-1005: the copy is a count of the text it copied, so the check recounts every row and reports
   * the ids that disagree. A row whose stored count is null after this step disagrees by definition:
   * `up` fills every row it can see, so a null left behind is a row it did not reach.
   */
  verify(ctx: MigrationContext): BackfillRun {
    const ranAt = new Date().toISOString()
    const empty: BackfillRun = {
      result: verifyBackfill({
        migration: 'source-word-count',
        compared: 0,
        mismatched: 0,
        sampleIds: [],
        batches: [],
        onCopy: false,
        ranAt,
      }),
      scanned: 0,
      truncated: false,
      complete: true,
      onCopy: false,
      batches: [],
      ranAt,
    }
    if (!ctx.hasTable('sources') || !ctx.hasColumn('sources', 'word_count')) return empty
    const rows = ctx.raw.prepare('SELECT id, content, word_count FROM sources').all() as {
      id: number
      content: string | null
      word_count: number | null
    }[]
    const disagreeing = rows.filter((row) => row.word_count !== countWords(row.content ?? ''))
    const batches = rows.length === 0 ? [] : [rows.length]
    return {
      result: verifyBackfill({
        migration: 'source-word-count',
        compared: rows.length,
        mismatched: disagreeing.length,
        sampleIds: disagreeing.slice(0, 5).map((row) => String(row.id)),
        batches,
        onCopy: false,
        ranAt,
      }),
      scanned: rows.length,
      truncated: false,
      complete: true,
      onCopy: false,
      batches,
      ranAt,
    }
  },
}
