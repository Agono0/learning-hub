import { describe, expect, it } from 'vitest'

import {
  BACKFILL_SAMPLE_SIZE,
  emptyBatches,
  recheckAfterWrites,
  verifyBackfill,
} from '../src/integrity/backfill-check'

const AT = '2026-12-01T00:00:00.000Z'

describe('REL-1005 backfill verification', () => {
  it('states what it compared, what disagreed and the first five ids', () => {
    const result = verifyBackfill({
      migration: '440-skill-ids',
      compared: 1000,
      mismatched: 7,
      sampleIds: ['a', 'b', 'c', 'd', 'e', 'f'],
      onCopy: true,
      ranAt: AT,
    })
    expect(result.sampleIds).toHaveLength(BACKFILL_SAMPLE_SIZE)
    expect(result.compared).toBe(1000)
  })

  it('blocks the contract step on any mismatch at all', () => {
    const clean = verifyBackfill({
      migration: 'm',
      compared: 10,
      mismatched: 0,
      sampleIds: [],
      onCopy: true,
      ranAt: AT,
    })
    expect(clean.blocksContractStep).toBe(false)
    const half = verifyBackfill({
      migration: 'm',
      compared: 10,
      mismatched: 1,
      sampleIds: [],
      onCopy: true,
      ranAt: AT,
    })
    expect(half.blocksContractStep).toBe(true)
  })

  it('records the batch count and names a batch that ran nothing', () => {
    const result = verifyBackfill({
      migration: 'm',
      compared: 300,
      mismatched: 0,
      sampleIds: [],
      batches: [100, 0, 200],
      onCopy: true,
      ranAt: AT,
    })
    expect(result.batchCount).toBe(3)
    expect(emptyBatches([100, 0, 200])).toEqual([1])
  })

  it('keeps the result with the migration record', () => {
    const result = verifyBackfill({
      migration: 'm',
      compared: 1,
      mismatched: 0,
      sampleIds: [],
      onCopy: false,
      ranAt: AT,
    })
    expect(result.keptWithMigrationRecord).toBe(true)
  })

  it('records a concurrent-write mismatch as a count and re-runs the check', () => {
    const first = verifyBackfill({
      migration: 'm',
      compared: 100,
      mismatched: 4,
      sampleIds: [],
      onCopy: false,
      ranAt: AT,
    })
    const second = recheckAfterWrites(first, {
      migration: 'm',
      compared: 100,
      mismatched: 1,
      sampleIds: [],
      onCopy: false,
      ranAt: AT,
    })
    expect(second.concurrentWriteMismatches).toBe(3)
    expect(second.result.blocksContractStep).toBe(true)
  })

  it('refuses impossible numbers', () => {
    expect(() =>
      verifyBackfill({
        migration: 'm',
        compared: 2,
        mismatched: 5,
        sampleIds: [],
        onCopy: true,
        ranAt: AT,
      }),
    ).toThrow()
  })
})
