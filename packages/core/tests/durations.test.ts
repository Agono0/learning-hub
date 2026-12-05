import { describe, expect, it } from 'vitest'

import {
  SLOWEST_LIST_SIZE,
  SLOW_UNIT_TEST_SECONDS,
  SUITE_FLAG_RATIO,
  recordSuiteRun,
  slowestTests,
  suiteReport,
  type SlowTest,
  type SuiteRun,
} from '../src/test-support/durations'

const JOBS = ['static', 'unit', 'e2e', 'ui', 'prod', 'gate']

function run(over: Partial<SuiteRun> = {}): SuiteRun {
  return {
    commit: 'abc1234',
    job: 'unit',
    durationSeconds: 600,
    timeoutSeconds: 1800,
    slowest: [
      { file: 'a.test.ts', testName: 'slow one', seconds: 12 },
      { file: 'b.test.ts', testName: 'slower one', seconds: 45 },
    ],
    ...over,
  }
}

describe('REL-1407 a suite that finishes inside its job', () => {
  it('records the duration, the timeout and the slowest tests', () => {
    const recorded = recordSuiteRun(run())
    expect(recorded.durationSeconds).toBe(600)
    expect(recorded.timeoutSeconds).toBe(1800)
    expect(recorded.slowest[0]!.testName).toBe('slower one')
  })

  it('keeps at most the slowest 20 tests', () => {
    const many: SlowTest[] = Array.from({ length: 30 }, (_, index) => ({
      file: `t${index}.test.ts`,
      testName: `test ${index}`,
      seconds: index,
    }))
    const kept = slowestTests(many)
    expect(kept).toHaveLength(SLOWEST_LIST_SIZE)
    expect(kept[0]!.seconds).toBe(29)
  })

  it('flags a suite above 70 percent of its timeout and shows the margin', () => {
    const report = suiteReport([run({ durationSeconds: 1300 })], JOBS)
    const entry = report.entries[0]!
    expect(SUITE_FLAG_RATIO).toBe(0.7)
    expect(entry.flagged).toBe(true)
    expect(entry.marginSeconds).toBe(500)
    expect(report.flaggedJobs).toEqual(['unit'])
  })

  it('does not flag a suite with room to spare', () => {
    const report = suiteReport([run({ durationSeconds: 600 })], JOBS)
    expect(report.entries[0]!.flagged).toBe(false)
    expect(report.flaggedJobs).toEqual([])
  })

  it('flags a unit test above 30 seconds and leaves other jobs alone', () => {
    const unit = suiteReport([run()], JOBS).entries[0]!
    expect(SLOW_UNIT_TEST_SECONDS).toBe(30)
    expect(unit.slowUnitTests.map((test) => test.testName)).toEqual(['slower one'])
    const e2e = suiteReport([run({ job: 'e2e' })], JOBS).entries[0]!
    expect(e2e.slowUnitTests).toEqual([])
  })

  it('never changes a timeout by itself', () => {
    const report = suiteReport([run({ durationSeconds: 1799 })], JOBS)
    expect(report.entries[0]!.timeoutChangedByMeasurement).toBe(false)
    expect(report.entries[0]!.timeoutSeconds).toBe(1800)
  })

  it('names the jobs it did not measure', () => {
    const report = suiteReport([run()], JOBS)
    expect(report.unmeasured).toEqual(['static', 'e2e', 'ui', 'prod', 'gate'])
  })

  it('orders the report by how close each suite is to its timeout', () => {
    const report = suiteReport(
      [
        run({ job: 'unit', durationSeconds: 600 }),
        run({ job: 'e2e', durationSeconds: 1400, timeoutSeconds: 1800 }),
      ],
      JOBS,
    )
    expect(report.entries.map((entry) => entry.job)).toEqual(['e2e', 'unit'])
  })

  it('refuses a run with no timeout to measure against', () => {
    expect(() => recordSuiteRun(run({ timeoutSeconds: 0 }))).toThrow()
  })
})
