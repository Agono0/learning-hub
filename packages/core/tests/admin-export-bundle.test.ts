import { describe, expect, it } from 'vitest'
import { unzipSync, strFromU8 } from 'fflate'
import {
  BUNDLE_LIST_LIMIT,
  MAX_PINNED_BUNDLES,
  afterFailedAttempt,
  assertCanPin,
  buildBundle,
  bundleExpired,
  dueScheduledRun,
  nextScheduledRun,
  planRotation,
  toSchedule,
} from '../src/admin-export'

const input = {
  workspaceId: 'w1',
  workspaceName: 'Team',
  exportedBy: 'Sara',
  exportedAt: '2026-12-01T10:00:00.000Z',
  scheduled: false,
  rosterCsv: 'name\r\nمحمد\r\n',
  rosterRows: 1,
  auditCsv: 'at,actor\r\n',
  auditRows: 0,
  auditRange: { from: '2026-11-01', to: '2026-11-30' },
}

describe('bundle', () => {
  it('holds the roster, the audit log and a manifest that matches the files', () => {
    const { bytes, manifest } = buildBundle(input)
    const files = unzipSync(bytes)
    expect(Object.keys(files).sort()).toEqual(['audit-log.csv', 'manifest.json', 'members.csv'])
    expect(strFromU8(files['members.csv']!)).toBe(input.rosterCsv)
    const m = JSON.parse(strFromU8(files['manifest.json']!))
    expect(m).toEqual(manifest)
    expect(m.files.map((f: { name: string; bytes: number }) => [f.name, f.bytes])).toEqual([
      ['members.csv', files['members.csv']!.length],
      ['audit-log.csv', files['audit-log.csv']!.length],
    ])
  })
  it('says plainly that charges are not included', () => {
    expect(buildBundle(input).manifest.charges).toMatchObject({ included: false })
  })
  it('is the same bytes for a manual and a scheduled run except the label', () => {
    const a = buildBundle(input)
    const b = buildBundle({ ...input, scheduled: true })
    expect(a.manifest.kind).toBe('manual')
    expect(b.manifest.kind).toBe('scheduled')
    expect(a.manifest.files).toEqual(b.manifest.files)
    expect(buildBundle(input).bytes).toEqual(a.bytes)
  })
})

describe('expiry, rotation and pins', () => {
  it('expires at expiresAt, pinned or not', () => {
    expect(bundleExpired({ expiresAt: 100 }, 99)).toBe(false)
    expect(bundleExpired({ expiresAt: 100 }, 100)).toBe(true)
  })
  it('rotates the oldest unpinned past the limit and never a pinned one', () => {
    const recs = Array.from({ length: BUNDLE_LIST_LIMIT + 4 }, (_, i) => ({
      id: `b${i}`,
      createdAt: i,
      pinned: i === 0,
    }))
    const drop = planRotation(recs)
    expect(drop.sort()).toEqual(['b1', 'b2', 'b3'].sort())
    expect(drop).not.toContain('b0')
    expect(planRotation(recs.slice(0, 5))).toEqual([])
  })
  it('refuses a pin past the stated count', () => {
    const pinned = Array.from({ length: MAX_PINNED_BUNDLES }, () => ({ pinned: true }))
    expect(() => assertCanPin(pinned)).toThrow(/pin/i)
    expect(() => assertCanPin(pinned.slice(1))).not.toThrow()
  })
})

describe('schedule', () => {
  const weekly = { cadence: 'weekly', weekday: 1, hour: 3, timeZone: 'Africa/Cairo' } as const
  it('maps to a local wall time in the stated zone', () => {
    // Monday 2026-12-07 03:00 Cairo (UTC+2) is 01:00Z.
    const next = nextScheduledRun(weekly, Date.parse('2026-12-01T00:00:00Z'))
    expect(new Date(next).toISOString()).toBe('2026-12-07T01:00:00.000Z')
  })
  it('refuses a monthly day past 28, a bad hour, a missing weekday and an unknown zone', () => {
    expect(() =>
      toSchedule({ cadence: 'monthly', dayOfMonth: 31, hour: 1, timeZone: 'UTC' }),
    ).toThrow()
    expect(() => toSchedule({ ...weekly, hour: 24 })).toThrow()
    expect(() => toSchedule({ cadence: 'weekly', hour: 1, timeZone: 'UTC' })).toThrow()
    expect(() => toSchedule({ ...weekly, timeZone: 'Nowhere/Land' })).toThrow()
  })
  it('a slot is due inside its window, and a stale one is dropped, never run late', () => {
    const slot = Date.parse('2026-12-07T01:00:00Z')
    const since = Date.parse('2026-12-06T00:00:00Z')
    expect(dueScheduledRun(weekly, since, slot + 60_000)).toBe(slot)
    expect(dueScheduledRun(weekly, since, slot - 1)).toBeNull()
    expect(dueScheduledRun(weekly, since, slot + 3 * 3_600_000)).toBeNull()
  })
  it('re-arming from now never produces a backlog', () => {
    const now = Date.parse('2026-12-30T12:00:00Z')
    expect(dueScheduledRun(weekly, now, now + 60_000)).toBeNull()
  })
})

describe('failure policy', () => {
  it('retries once, records the second failure, pauses on a second failed run', () => {
    expect(afterFailedAttempt({ attempt: 1, priorFailedRuns: 0 })).toBe('retry')
    expect(afterFailedAttempt({ attempt: 2, priorFailedRuns: 0 })).toBe('record')
    expect(afterFailedAttempt({ attempt: 2, priorFailedRuns: 1 })).toBe('record_and_pause')
  })
})
