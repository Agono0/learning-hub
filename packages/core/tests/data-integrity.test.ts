/** Data integrity: the pure half, the checks, the summary and the repair plan (22.9 REL-1001). */
import { describe, expect, it } from 'vitest'
import {
  DATA_INTEGRITY_LIMIT,
  EMPTY_INTEGRITY_REPORT,
  INTEGRITY_CHECKS,
  describeIntegrityRepair,
  integrityCheck,
  integrityCheckDefinition,
  planIntegrityRepair,
  summarizeIntegrity,
  type IntegrityCheckFinding,
  type DataIntegrityReport,
} from '../src/integrity/data-integrity'

const check = (over: Partial<IntegrityCheckFinding> & { id: IntegrityCheckFinding['id'] }) =>
  ({ count: 0, ids: [], reasons: [], ...over }) as IntegrityCheckFinding

const report = (checks: IntegrityCheckFinding[], scanIncomplete = false): DataIntegrityReport => ({
  checks,
  scanIncomplete,
})

describe('the checks', () => {
  it('runs in a fixed order, cheapest-to-explain first', () => {
    expect(INTEGRITY_CHECKS.map((entry) => entry.id)).toEqual([
      'orphan-bytes',
      'broken-embed',
      'stale-search-rows',
      'orphan-embeddings',
      'orphan-bullets',
      'dangling-note-links',
      'broken-relation-cell',
      'stale-link-index',
    ])
  })

  it('marks the three checks that are never repaired, and only those', () => {
    const reportOnly = INTEGRITY_CHECKS.filter((entry) => entry.mode === 'report').map((e) => e.id)
    expect(reportOnly).toEqual(['broken-embed', 'broken-relation-cell', 'stale-link-index'])
    for (const entry of INTEGRITY_CHECKS) {
      if (entry.mode === 'repair') expect(entry.repairs).toBeTruthy()
      else expect(entry.repairs).toBeUndefined()
    }
  })

  it('refuses an id it does not know instead of guessing a mode for it', () => {
    expect(integrityCheckDefinition('orphan-bytes').mode).toBe('repair')
    expect(() => integrityCheckDefinition('made-up' as never)).toThrow(/unknown integrity check/)
  })
})

describe('the summary', () => {
  it('separates what a repair can clear from what is only reported', () => {
    const summary = summarizeIntegrity(
      report([
        check({ id: 'orphan-bytes', count: 2, bytes: 4096 }),
        check({ id: 'broken-embed', count: 3 }),
        check({ id: 'orphan-bullets', count: 1 }),
        check({ id: 'broken-relation-cell', count: 4 }),
      ]),
    )
    expect(summary).toEqual({
      problems: 10,
      repairable: 3,
      reported: 7,
      bytes: 4096,
      failing: 4,
      scanIncomplete: false,
    })
  })

  it('says nothing is wrong only when every check is empty', () => {
    expect(summarizeIntegrity(EMPTY_INTEGRITY_REPORT)).toEqual({
      problems: 0,
      repairable: 0,
      reported: 0,
      bytes: 0,
      failing: 0,
      scanIncomplete: false,
    })
  })

  it('carries the truncated-scan flag through, because a clean scan is not the same as a finished one', () => {
    expect(summarizeIntegrity(report([], true)).scanIncomplete).toBe(true)
  })
})

describe('the repair plan', () => {
  const five = report([check({ id: 'orphan-bullets', count: 5, ids: ['1', '2', '3', '4', '5'] })])

  it('acts on what the cap allows and counts what it leaves from everything found', () => {
    const plan = planIntegrityRepair(five, 'orphan-bullets', 3)
    expect(plan).toEqual({
      check: 'orphan-bullets',
      ids: ['1', '2', '3'],
      deferred: 2,
      refused: null,
    })
  })

  it('never plans a negative or zero cap into rows', () => {
    expect(planIntegrityRepair(five, 'orphan-bullets', 0).ids).toEqual([])
    expect(planIntegrityRepair(five, 'orphan-bullets', -4).ids).toEqual([])
    expect(planIntegrityRepair(five, 'orphan-bullets').ids).toHaveLength(5)
    expect(DATA_INTEGRITY_LIMIT).toBeGreaterThan(0)
  })

  it('plans nothing for a report-only check and says so', () => {
    const withEmbeds = report([check({ id: 'broken-embed', count: 2, ids: ['f1'] })])
    expect(planIntegrityRepair(withEmbeds, 'broken-embed')).toEqual({
      check: 'broken-embed',
      ids: [],
      deferred: 0,
      refused: 'report-only',
    })
    const withRelation = report([check({ id: 'broken-relation-cell', count: 1, ids: ['r:p:t'] })])
    expect(planIntegrityRepair(withRelation, 'broken-relation-cell').refused).toBe('report-only')
  })

  it('refuses the attachment repair on a truncated scan, and only that one', () => {
    const truncated = report(
      [
        check({ id: 'orphan-bytes', count: 1, ids: ['h1'], bytes: 10 }),
        check({ id: 'orphan-bullets', count: 1, ids: ['1'] }),
      ],
      true,
    )
    expect(planIntegrityRepair(truncated, 'orphan-bytes')).toMatchObject({
      ids: [],
      refused: 'scan-incomplete',
    })
    // The others act on ids they saw, so a short sample shortens the count, not the safety.
    expect(planIntegrityRepair(truncated, 'orphan-bullets')).toMatchObject({
      ids: ['1'],
      refused: null,
    })
  })

  it('plans nothing for a check that found nothing, without calling it refused', () => {
    expect(planIntegrityRepair(report([]), 'orphan-embeddings')).toEqual({
      check: 'orphan-embeddings',
      ids: [],
      deferred: 0,
      refused: null,
    })
  })
})

describe('the audit line', () => {
  it('names every planned row and the rows left behind', () => {
    const plan = planIntegrityRepair(
      report([check({ id: 'orphan-bullets', count: 3, ids: ['7', '8'] })]),
      'orphan-bullets',
      2,
    )
    expect(describeIntegrityRepair(plan)).toEqual([
      'orphan-bullets: repair 7',
      'orphan-bullets: repair 8',
      'orphan-bullets: 1 left for a later run',
    ])
  })

  it('records a refusal as a refusal, not as an empty repair', () => {
    expect(describeIntegrityRepair(planIntegrityRepair(report([]), 'broken-embed'))).toEqual([
      'broken-embed: reported only, nothing is repaired',
    ])
    expect(
      describeIntegrityRepair(
        planIntegrityRepair(
          report([check({ id: 'orphan-bytes', count: 1, ids: ['h'] })], true),
          'orphan-bytes',
        ),
      ),
    ).toEqual(['orphan-bytes: refused, the scan was truncated'])
  })
})

describe('reading a report', () => {
  it('finds a check by id and says nothing for one that did not run', () => {
    const one = report([check({ id: 'orphan-bullets', count: 2 })])
    expect(integrityCheck(one, 'orphan-bullets')?.count).toBe(2)
    expect(integrityCheck(one, 'orphan-bytes')).toBeUndefined()
  })
})
