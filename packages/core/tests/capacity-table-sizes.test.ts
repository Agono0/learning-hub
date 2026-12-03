import { describe, expect, it } from 'vitest'

import {
  ACCOUNT_BUDGET_BYTES,
  BACKLOG_ALERT_DEPTH,
  COURSE_BUDGET_BYTES,
  GROWTH_FLAG_SHARE,
  JOB_LIMITS,
  MEASUREMENT_RETENTION_DAYS,
  backlogAlerts,
  figuresWithoutPeople,
  formatBytes,
  growthFlags,
  jobsWithoutLimits,
  measurementRun,
  retentionCutoff,
  shouldSkipRun,
  unreferencedOlderThan,
  uploadRefusal,
  type TableMeasurement,
} from '../src/capacity/table-sizes'

const at = (table: string, sizeBytes: number, rowEstimate = 10): TableMeasurement => ({
  table,
  rowEstimate,
  sizeBytes,
  measuredAt: '2026-12-01T00:00:00.000Z',
})

describe('REL-1101 knowing how big the database is', () => {
  it('measures every table the schema names and records the ones statistics did not report', () => {
    const run = measurementRun({
      tables: ['cards', 'revlog', 'deck'],
      statistics: [at('cards', 1024), at('revlog', 2048)],
      measuredAt: '2026-12-02T00:00:00.000Z',
    })
    expect(run.measurements.map((row) => row.table)).toEqual(['cards', 'revlog'])
    expect(run.missing).toEqual(['deck'])
    expect(run.measurements[0]?.measuredAt).toBe('2026-12-02T00:00:00.000Z')
  })

  it('keeps the stated number of days of history', () => {
    expect(MEASUREMENT_RETENTION_DAYS).toBe(90)
    expect(retentionCutoff('2026-12-02T00:00:00.000Z')).toBe('2026-09-03T00:00:00.000Z')
  })

  it('flags growth past the stated share with both counts', () => {
    const flags = growthFlags([at('revlog', 1000)], [at('revlog', 1300)])
    expect(GROWTH_FLAG_SHARE).toBe(0.2)
    expect(flags).toHaveLength(1)
    expect(flags[0]?.detail).toContain('1300')
    expect(flags[0]?.detail).toContain('1000')
    expect(flags[0]?.share).toBeCloseTo(0.3)
  })

  it('does not flag growth inside the share', () => {
    expect(growthFlags([at('revlog', 1000)], [at('revlog', 1100)])).toEqual([])
  })

  it('flags a table that grew from empty rather than dividing by zero', () => {
    const flags = growthFlags([at('cards', 0)], [at('cards', 4096)])
    expect(flags).toHaveLength(1)
    expect(flags[0]?.detail).toContain('from 0 bytes')
  })

  it('leaves a table it has no earlier measurement for alone', () => {
    expect(growthFlags([], [at('cards', 9999)])).toEqual([])
  })
})

describe('REL-1102 storage growth and the object store', () => {
  it('refuses an upload over the course budget before writing, naming budget and use', () => {
    const refusal = uploadRefusal({
      incomingBytes: 10 * 1024 * 1024,
      course: {
        scope: 'course',
        scopeId: 'c1',
        bytes: COURSE_BUDGET_BYTES - 1024,
        objectCount: 3,
        measuredAt: '2026-12-02T00:00:00.000Z',
      },
    })
    expect(refusal?.refused).toBe(true)
    expect(refusal?.scope).toBe('course')
    expect(refusal?.detail).toContain('500 MB')
  })

  it('refuses an upload over the account budget when the course has room', () => {
    const refusal = uploadRefusal({
      incomingBytes: 10 * 1024 * 1024,
      course: {
        scope: 'course',
        scopeId: 'c1',
        bytes: 1024,
        objectCount: 1,
        measuredAt: '2026-12-02T00:00:00.000Z',
      },
      account: {
        scope: 'account',
        scopeId: 'a1',
        bytes: ACCOUNT_BUDGET_BYTES - 1024,
        objectCount: 40,
        measuredAt: '2026-12-02T00:00:00.000Z',
      },
    })
    expect(refusal?.scope).toBe('account')
  })

  it('allows an upload with room on both', () => {
    expect(uploadRefusal({ incomingBytes: 1024 })).toBeNull()
  })

  it('keeps figures per course and per account, never per learner', () => {
    const uses = figuresWithoutPeople([
      { scope: 'course', scopeId: 'c1', bytes: 1, objectCount: 1, measuredAt: 'x' },
      { scope: 'total', scopeId: 'all', bytes: 2, objectCount: 2, measuredAt: 'x' },
    ])
    expect(uses.map((use) => use.scope)).toEqual(['course'])
  })

  it('lists unreferenced objects with their age', () => {
    const rows = unreferencedOlderThan(
      [
        { key: 'old', bytes: 10, lastModified: '2026-10-01T00:00:00.000Z' },
        { key: 'new', bytes: 10, lastModified: '2026-12-01T00:00:00.000Z' },
      ],
      '2026-12-02T00:00:00.000Z',
    )
    expect(rows.map((row) => row.key)).toEqual(['old'])
    expect(rows[0]?.ageDays).toBe(62)
  })
})

describe('REL-1103 worker job limits', () => {
  it('states a limit for every job kind and names the ones without one', () => {
    expect(jobsWithoutLimits(JOB_LIMITS.map((limit) => limit.kind))).toEqual([])
    expect(jobsWithoutLimits(['capacity-measurement', 'mystery-job'])).toEqual(['mystery-job'])
  })

  it('skips a run when the previous one is still going, and says why', () => {
    const limit = JOB_LIMITS[0]!
    const skipped = shouldSkipRun({
      runningSince: '2026-12-02T00:00:00.000Z',
      now: '2026-12-02T00:01:00.000Z',
      limit,
    })
    expect(skipped.skip).toBe(true)
    expect(skipped.detail).toContain('skipped')
    expect(shouldSkipRun({ runningSince: null, now: '2026-12-02T00:01:00.000Z', limit }).skip).toBe(
      false,
    )
  })

  it('alerts only after a backlog above the depth for two runs', () => {
    expect(BACKLOG_ALERT_DEPTH).toBe(500)
    const deep = BACKLOG_ALERT_DEPTH + 1
    expect(backlogAlerts([{ kind: 'a', depth: deep }])).toEqual([])
    expect(
      backlogAlerts([
        { kind: 'a', depth: deep },
        { kind: 'a', depth: deep },
      ]),
    ).toHaveLength(1)
    expect(
      backlogAlerts([
        { kind: 'a', depth: deep },
        { kind: 'a', depth: 1 },
        { kind: 'a', depth: deep },
      ]),
    ).toEqual([])
  })
})

describe('formatBytes', () => {
  it('reads as a size a person can use', () => {
    expect(formatBytes(512)).toBe('512 bytes')
    expect(formatBytes(2048)).toBe('2 KB')
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB')
    expect(formatBytes(COURSE_BUDGET_BYTES)).toBe('500 MB')
    expect(formatBytes(ACCOUNT_BUDGET_BYTES)).toBe('2.0 GB')
  })
})
