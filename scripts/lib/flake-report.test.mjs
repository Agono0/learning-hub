/**
 * The flake report (spec 22/12 REL-1401, REL-1402). Fixture retry sets.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildFlakeReport, COMMIT_FLAG_AT } from './flake-report.mjs'

const TODAY = '2026-12-01'
const JOBS = { unit: 1200, e2e: 2700 }

describe('buildFlakeReport (REL-1402)', () => {
  it('orders by flake count times job duration, so a 45 minute job outranks a 20 minute one', () => {
    const records = [
      { test: 'slow.test', job: 'e2e', at: '2026-11-30' },
      { test: 'fast.test', job: 'unit', at: '2026-11-30' },
      { test: 'fast.test', job: 'unit', at: '2026-11-29' },
    ]
    const report = buildFlakeReport(records, { today: TODAY, jobSeconds: JOBS })
    assert.deepEqual(
      report.rows.map((r) => [r.test, r.flakes, r.cost]),
      [
        ['slow.test', 1, 2700],
        ['fast.test', 2, 2400],
      ],
    )
  })

  it('drops a test with no flake in 30 days and keeps one flaked on day 30', () => {
    const records = [
      { test: 'gone.test', job: 'unit', at: '2026-10-31' },
      { test: 'edge.test', job: 'unit', at: '2026-11-01' },
    ]
    const report = buildFlakeReport(records, { today: TODAY, jobSeconds: JOBS })
    assert.deepEqual(
      report.rows.map((r) => r.test),
      ['edge.test'],
    )
  })

  it('lists a test with no owner as unowned and never hides it', () => {
    const records = [
      { test: 'owned.test', job: 'unit', at: TODAY },
      { test: 'orphan.test', job: 'unit', at: TODAY },
    ]
    const report = buildFlakeReport(records, {
      today: TODAY,
      jobSeconds: JOBS,
      owners: { 'owned.test': 'Dana' },
    })
    assert.equal(report.unownedCount, 1)
    assert.equal(report.rows.find((r) => r.test === 'orphan.test').owner, 'unowned')
    assert.equal(report.rows.find((r) => r.test === 'owned.test').owner, 'Dana')
  })

  it('reads only the stored records: an empty input gives an empty report', () => {
    const report = buildFlakeReport([], { today: TODAY })
    assert.equal(report.testCount, 0)
    assert.deepEqual(report.rows, [])
  })

  it('flags a commit with more than five flakes as an environment suspect', () => {
    const records = Array.from({ length: COMMIT_FLAG_AT + 1 }, (_, i) => ({
      test: `t${i}.test`,
      job: 'unit',
      at: TODAY,
      commit: 'abc123',
    }))
    const report = buildFlakeReport(records, { today: TODAY, jobSeconds: JOBS })
    assert.deepEqual(report.flaggedCommits, [{ commit: 'abc123', flakes: COMMIT_FLAG_AT + 1 }])
  })

  it('refuses a missing or malformed today', () => {
    assert.throws(() => buildFlakeReport([], {}), /today as YYYY-MM-DD/)
  })
})
