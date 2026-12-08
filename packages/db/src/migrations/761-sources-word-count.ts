import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'
import { countWords } from '@learning-hub/core/word-count'

/**
 * PROVISIONAL NUMBER. 761 is a placeholder, not an assignment: the integration lead has held all
 * migration numbers and has not sent one for this change yet. Do not merge this file until he does.
 * When he does, the renumber is this filename, the `id` below, one import line and one registry
 * line in `index.ts` - nothing else in the tree refers to the number.
 *
 * The length of a reading source in words, stored on the row (#5806).
 *
 * The shelf shows a document's size, and the only place that number came from was the body
 * itself: `/api/reading?fields=lean` counted the text on every request, and the list query read
 * every document body out of the database to do it. A stored count is the piece that has to exist
 * before the list can stop selecting `content` at all.
 *
 * `countWords` is the same definition the client and the route already use, imported rather than
 * re-derived, so a stored count and a counted one cannot disagree about what a word is. Words are
 * whitespace runs, which counts an Arabic sentence the same way it counts an English one.
 *
 * Additive and idempotent: `addColumn` returns without touching a database that already has the
 * column (a fresh one is built from `schema.ts`), and the backfill writes the same value on a
 * second run. The step copies data, so `verify` re-reads every row and compares it against
 * `countWords`, and a disagreement rolls the transaction back rather than recording a half fill.
 */
const TABLE = 'sources'
// Contexts are created per runner invocation. Never share a capture between connections or retries.
const beforeCounts = new WeakMap<MigrationContext, number>()
/** The table was absent when `up` ran, so there is no count to compare - only an absence to keep. */
const ABSENT = -1

function rowCount(ctx: MigrationContext): number {
  const row = ctx.raw.prepare(`SELECT COUNT(*) AS n FROM "${TABLE}"`).get() as { n: number }
  if (!Number.isSafeInteger(row.n) || row.n < 0) throw new Error('761: invalid row count')
  return row.n
}

export const sourcesWordCountMigration: Migration = {
  id: 761,
  name: 'sources-word-count',
  up(ctx) {
    beforeCounts.delete(ctx)
    if (!ctx.hasTable(TABLE)) {
      beforeCounts.set(ctx, ABSENT)
      return
    }
    const before = rowCount(ctx)
    ctx.addColumn(TABLE, 'word_count', 'INTEGER NOT NULL DEFAULT 0')
    const rows = ctx.raw.prepare(`SELECT id, content FROM "${TABLE}"`).all() as {
      id: number
      content: string | null
    }[]
    const write = ctx.raw.prepare(`UPDATE "${TABLE}" SET word_count = ? WHERE id = ?`)
    for (const row of rows) write.run(countWords(row.content ?? ''), row.id)
    beforeCounts.set(ctx, before)
  },
  verify(ctx): BackfillRun {
    const before = beforeCounts.get(ctx)
    // Consume before reading anything that can throw. A second verify cannot reuse this capture.
    beforeCounts.delete(ctx)
    if (before === undefined) throw new Error('761: missing pre-step count capture')
    const ranAt = new Date().toISOString()
    if (before === ABSENT) {
      if (ctx.hasTable(TABLE)) throw new Error('761: the table appeared while the step ran')
      return {
        result: verifyBackfill({
          migration: 'sources-word-count',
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
    }
    const after = rowCount(ctx)
    if (after !== before) throw new Error(`761: row count changed from ${before} to ${after}`)
    const rows = ctx.raw.prepare(`SELECT id, content, word_count FROM "${TABLE}"`).all() as {
      id: number
      content: string | null
      word_count: number
    }[]
    const sampleIds: number[] = []
    let mismatched = 0
    for (const row of rows) {
      if (row.word_count !== countWords(row.content ?? '')) {
        mismatched += 1
        if (sampleIds.length < 5) sampleIds.push(row.id)
      }
    }
    const batches = before === 0 ? [] : [before]
    return {
      result: verifyBackfill({
        migration: 'sources-word-count',
        compared: rows.length,
        mismatched,
        sampleIds,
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
