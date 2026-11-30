import { describe, expect, it } from 'vitest'
import {
  RETENTION_SCHEDULE,
  planRetention,
  retentionCutoffMs,
  scheduledTables,
} from '../src/retention/schedule'

const rule = (kind: string) => RETENTION_SCHEDULE.find((r) => r.kind === kind)!
const NOW = Date.UTC(2026, 10, 30)

describe('retention schedule (spec 22/05 REL-601)', () => {
  it('lists each kind once with a reason', () => {
    expect(new Set(scheduledTables()).size).toBe(RETENTION_SCHEDULE.length)
    for (const r of RETENTION_SCHEDULE) expect(r.reason.length).toBeGreaterThan(5)
  })

  it('computes cutoffs in days and months', () => {
    expect(retentionCutoffMs(rule('telemetry'), NOW)).toBe(NOW - 90 * 86_400_000)
    expect(retentionCutoffMs(rule('access-logs'), NOW)).toBe(Date.UTC(2025, 10, 30))
    expect(retentionCutoffMs(rule('certificates'), NOW)).toBeNull()
  })

  it('skips exempt rows and says why, and batches the rest', () => {
    const old = NOW - 200 * 86_400_000
    const rows = [
      { id: 1, lastAtMs: old },
      { id: 2, lastAtMs: old, exemptBy: 'support-case' as const },
      { id: 3, lastAtMs: old },
      { id: 4, lastAtMs: NOW },
      { id: 5, lastAtMs: old },
    ]
    const plan = planRetention(rule('telemetry'), rows, NOW, 2)
    expect(plan.ids).toEqual([1, 3])
    expect(plan.more).toBe(true)
    expect(plan.skipped).toEqual([{ id: 2, why: 'exempt-support-case' }])
  })

  it('never deletes a certificate while its course exists', () => {
    const plan = planRetention(
      rule('certificates'),
      [{ id: 9, lastAtMs: 0, courseExists: true }],
      NOW,
    )
    expect(plan.ids).toEqual([])
    expect(plan.skipped).toEqual([{ id: 9, why: 'course-exists' }])
  })

  it('ignores rows with a bad timestamp and a bad batch size', () => {
    const plan = planRetention(
      rule('drafts'),
      [
        { id: 1, lastAtMs: NaN },
        { id: 2, lastAtMs: 0 },
      ],
      NOW,
      -3,
    )
    expect(plan.ids).toEqual([2])
  })
})
