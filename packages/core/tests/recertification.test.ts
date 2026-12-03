/** Counts of a bulk re-certification run (LMS-137). */
import { describe, expect, it } from 'vitest'
import {
  RECERT_BATCH,
  addOutcome,
  batchesFor,
  emptyCounts,
  percentDone,
} from '../src/courses/recertification'

describe('recertification counts', () => {
  it('bounds a batch at 500 and counts batches', () => {
    expect(RECERT_BATCH).toBe(500)
    expect([0, 1, 500, 501, 600, 1000].map(batchesFor)).toEqual([0, 1, 1, 2, 2, 2])
  })

  it('counts each outcome once and groups failures by reason', () => {
    let c = emptyCounts(5)
    for (const o of [
      { kind: 'reissued' },
      { kind: 'current' },
      { kind: 'skipped' },
      { kind: 'failed', code: 'audit_stale' },
      { kind: 'failed', code: 'audit_stale' },
    ] as const) {
      c = addOutcome(c, o)
    }
    expect(c).toMatchObject({
      processed: 5,
      reissued: 1,
      current: 1,
      skipped: 1,
      failed: 2,
      failures: { audit_stale: 2 },
    })
    expect(emptyCounts(5).failures).toEqual({})
  })

  it('reports percent done within 0 to 100', () => {
    expect(percentDone(emptyCounts(0))).toBe(100)
    expect(percentDone({ ...emptyCounts(200), processed: 50 })).toBe(25)
    expect(percentDone({ ...emptyCounts(10), processed: 99 })).toBe(100)
  })
})
