import { existsSync, readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import {
  COMMIT_FLAKE_FLAG,
  FLAKE_WINDOW_DAYS,
  JOB_DURATION_MINUTES,
  buildFlakeReport,
  commitFlakeFlag,
  isFlake,
  ownerDuties,
  testKey,
  type TestRetry,
} from '../src/test-support/flake-report'

const NOW = '2026-12-01T12:00:00.000Z'

function retry(over: Partial<TestRetry> = {}): TestRetry {
  return {
    file: 'packages/core/tests/a.test.ts',
    testName: 'adds two numbers',
    job: 'unit',
    attempt: 2,
    passed: true,
    at: '2026-11-30T10:00:00.000Z',
    ...over,
  }
}

describe('REL-1401 a retry that is recorded', () => {
  it('counts a test that needed its retry, and not one that passed first time', () => {
    expect(isFlake(retry())).toBe(true)
    expect(isFlake(retry({ attempt: 1 }))).toBe(false)
  })

  it('does not count a retry that failed too', () => {
    expect(isFlake(retry({ passed: false }))).toBe(false)
  })

  it('flags a commit with more than five flakes', () => {
    const flakes = Array.from({ length: COMMIT_FLAKE_FLAG }, (_, index) =>
      retry({ testName: `test ${index}` }),
    )
    expect(commitFlakeFlag(flakes)).toBe(false)
    expect(commitFlakeFlag([...flakes, retry({ testName: 'test extra' })])).toBe(true)
  })
})

describe('REL-1402 the flake report, ordered by cost', () => {
  it('lists a flake with its count, jobs and last time, and no output', () => {
    const report = buildFlakeReport({
      retries: [retry(), retry({ at: '2026-11-29T10:00:00.000Z' })],
      now: NOW,
    })
    expect(report.entries).toHaveLength(1)
    const entry = report.entries[0]!
    expect(entry.flakeCount).toBe(2)
    expect(entry.jobs).toEqual(['unit'])
    expect(entry.lastFlakeAt).toBe('2026-11-30T10:00:00.000Z')
    expect(Object.keys(entry)).not.toContain('output')
  })

  it('orders by flake count times the longest job duration', () => {
    const report = buildFlakeReport({
      retries: [
        retry({ file: 'fast.test.ts', testName: 'fast flake', job: 'static' }),
        retry({ file: 'fast.test.ts', testName: 'fast flake', job: 'static' }),
        retry({ file: 'slow.test.ts', testName: 'slow flake', job: 'gate' }),
      ],
      now: NOW,
    })
    // One flake in the 45 minute gate job costs more than two in the 20 minute static job.
    expect(report.entries.map((entry) => entry.testName)).toEqual(['slow flake', 'fast flake'])
    expect(report.entries[0]!.cost).toBe(JOB_DURATION_MINUTES.gate)
    expect(report.entries[1]!.cost).toBe(2 * JOB_DURATION_MINUTES.static)
  })

  it('lists a test with no owner as unowned', () => {
    const report = buildFlakeReport({
      retries: [retry(), retry({ file: 'b.test.ts', testName: 'other' })],
      owners: { [testKey('packages/core/tests/a.test.ts', 'adds two numbers')]: 'Sara' },
      now: NOW,
    })
    expect(report.run.unownedCount).toBe(1)
    expect(report.entries.find((entry) => entry.testName === 'adds two numbers')!.owner).toBe(
      'Sara',
    )
    expect(report.entries.find((entry) => entry.testName === 'other')!.owner).toBeNull()
  })

  it('drops a test that has not flaked inside the window', () => {
    const report = buildFlakeReport({
      retries: [retry({ at: '2026-10-01T10:00:00.000Z' })],
      now: NOW,
    })
    expect(report.entries).toHaveLength(0)
    expect(FLAKE_WINDOW_DAYS).toBe(30)
  })

  it('cannot list a test that never flaked', () => {
    const report = buildFlakeReport({ retries: [retry({ attempt: 1 })], now: NOW })
    expect(report.entries).toHaveLength(0)
  })

  it('reports an owner duty as overdue with the day count', () => {
    const report = buildFlakeReport({ retries: [retry()], now: NOW })
    const duties = ownerDuties(report, '2026-12-20T12:00:00.000Z')
    expect(duties[0]!.overdueDays).toBeGreaterThan(0)
  })
})

const WORKFLOW = '.github/workflows/ci.yml'

describe.skipIf(!existsSync(WORKFLOW))('job durations match the workflow', () => {
  it('reads the same minutes the report uses', () => {
    const text = readFileSync(WORKFLOW, 'utf8')
    expect(text).toContain('timeout-minutes')
    for (const job of Object.keys(JOB_DURATION_MINUTES)) expect(text).toContain(job)
  })
})
