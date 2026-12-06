import { describe, expect, it } from 'vitest'

import {
  BACKFILL_SCAN_LIMIT,
  backfillQueries,
  batchCounts,
  blocksContractStep,
  type BackfillRun,
} from '../src/integrity/backfill-run'
import { verifyBackfill } from '../src/integrity/backfill-check'

const spec = {
  migration: '500-skill-ids',
  table: 'cards',
  newColumn: 'skill_id',
  sourceColumn: 'legacy_skill',
}

describe('REL-1005 the verification query is generated from the spec', () => {
  it('reads the same table, key and columns the spec names', () => {
    const queries = backfillQueries(spec)
    expect(queries.compared).toContain('FROM "cards"')
    expect(queries.mismatched).toContain('"skill_id" IS NOT "legacy_skill"')
    // Null-safe: a NULL that should hold a value is a mismatch, not an unknown.
    expect(queries.mismatched).not.toContain('<>')
    expect(queries.sampleIds).toContain('ORDER BY id')
  })

  it('bounds the mismatch scan and states the bound it used', () => {
    expect(backfillQueries(spec).limit).toBe(BACKFILL_SCAN_LIMIT)
    expect(backfillQueries({ ...spec, limit: 25 }).limit).toBe(25)
    expect(backfillQueries({ ...spec, limit: 25 }).mismatched).toContain('LIMIT 25')
  })

  it('shares an extra predicate between the two counts', () => {
    const queries = backfillQueries({ ...spec, where: '"deck_id" = 4' })
    expect(queries.compared).toContain('WHERE "deck_id" = 4')
    expect(queries.mismatched).toContain('WHERE "deck_id" = 4')
  })

  it('quotes an identifier that would otherwise break the statement', () => {
    const queries = backfillQueries({ ...spec, table: 'odd"name' })
    expect(queries.compared).toContain('"odd""name"')
  })
})

describe('REL-1005 batch counts', () => {
  it('records a batch per size and a short last batch', () => {
    expect(batchCounts(300, 100)).toEqual([100, 100, 100])
    expect(batchCounts(250, 100)).toEqual([100, 100, 50])
  })

  it('treats an unbatched run as one batch, including an empty one', () => {
    expect(batchCounts(0)).toEqual([0])
    expect(batchCounts(7)).toEqual([7])
  })
})

describe('REL-1005 an incomplete check never passes', () => {
  const run = (truncated: boolean, mismatched: number): BackfillRun => ({
    result: verifyBackfill({
      migration: spec.migration,
      compared: 5000,
      mismatched,
      sampleIds: [],
      onCopy: false,
      ranAt: '2026-12-05T00:00:00.000Z',
    }),
    scanned: 5000,
    truncated,
    complete: !truncated,
    onCopy: false,
    batches: [5000],
    ranAt: '2026-12-05T00:00:00.000Z',
  })

  it('passes only when the scan read the table and found nothing', () => {
    expect(blocksContractStep(run(false, 0))).toBe(false)
  })

  it('blocks on a mismatch, and blocks when the scan stopped early with none', () => {
    expect(blocksContractStep(run(false, 1))).toBe(true)
    expect(blocksContractStep(run(true, 0))).toBe(true)
  })
})
