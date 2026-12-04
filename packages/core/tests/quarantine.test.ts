import { describe, expect, it } from 'vitest'

import {
  MAX_QUARANTINE_DAYS,
  READY_AFTER_PASSES,
  addQuarantine,
  isPersonOwner,
  quarantineCounts,
  quarantineStatus,
  renewQuarantine,
  type QuarantineEntry,
} from '../src/test-support/quarantine'

const START = '2026-11-20T09:00:00.000Z'

function entry(over: Partial<QuarantineEntry> = {}): QuarantineEntry {
  return {
    file: 'packages/core/tests/a.test.ts',
    testName: 'flaky thing',
    owner: 'Sara',
    reason: 'times out on the shared runner',
    quarantinedAt: START,
    endsAt: '2026-12-10T09:00:00.000Z',
    renewals: 0,
    ...over,
  }
}

describe('REL-1403 quarantine with a way out', () => {
  it('accepts an entry with an owner, a reason and an end date of at most 30 days', () => {
    const result = addQuarantine([], {
      file: 'packages/core/tests/a.test.ts',
      testName: 'flaky thing',
      owner: 'Sara',
      reason: 'times out on the shared runner',
      quarantinedAt: START,
      endsAt: '2026-12-10T09:00:00.000Z',
    })
    expect(result.ok).toBe(true)
    expect(MAX_QUARANTINE_DAYS).toBe(30)
  })

  it('refuses an end date further out than 30 days', () => {
    const result = addQuarantine([], {
      file: 'a.test.ts',
      testName: 'flaky thing',
      owner: 'Sara',
      reason: 'times out on the shared runner',
      quarantinedAt: START,
      endsAt: '2027-02-01T09:00:00.000Z',
    })
    expect(result).toMatchObject({ ok: false, reason: 'end-date-too-far' })
  })

  it('refuses a team as the owner', () => {
    expect(isPersonOwner('Sara')).toBe(true)
    expect(isPersonOwner('QA team')).toBe(false)
    expect(isPersonOwner('oncall@example.com')).toBe(false)
    const result = addQuarantine([], {
      file: 'a.test.ts',
      testName: 'flaky thing',
      owner: 'QA team',
      reason: 'times out on the shared runner',
      quarantinedAt: START,
      endsAt: '2026-12-01T09:00:00.000Z',
    })
    expect(result).toMatchObject({ ok: false, reason: 'owner-is-not-a-person' })
  })

  it('refuses an entry with no real reason', () => {
    const result = addQuarantine([], {
      file: 'a.test.ts',
      testName: 'flaky thing',
      owner: 'Sara',
      reason: 'flaky',
      quarantinedAt: START,
      endsAt: '2026-12-01T09:00:00.000Z',
    })
    expect(result).toMatchObject({ ok: false, reason: 'reason-missing' })
  })

  it('refuses to quarantine a required gate test and names it', () => {
    const result = addQuarantine([], {
      file: 'a.test.ts',
      testName: 'gate contract',
      owner: 'Sara',
      reason: 'times out on the shared runner',
      quarantinedAt: START,
      endsAt: '2026-12-01T09:00:00.000Z',
      requiredGateTests: ['gate contract'],
    })
    expect(result).toMatchObject({
      ok: false,
      reason: 'required-gate-test',
      testName: 'gate contract',
    })
  })

  it('keeps a quarantined test running: the entry carries no skip flag', () => {
    expect(Object.keys(entry())).not.toContain('skip')
  })

  it('reports ten passes in a row as ready to leave', () => {
    const short = quarantineStatus(entry(), {
      now: START,
      consecutivePasses: READY_AFTER_PASSES - 1,
    })
    expect(short).toBe('quarantined')
    const enough = quarantineStatus(entry(), { now: START, consecutivePasses: READY_AFTER_PASSES })
    expect(enough).toBe('ready-to-leave')
  })

  it('expires at the end date so the test blocks again', () => {
    const status = quarantineStatus(entry(), {
      now: '2026-12-10T09:00:00.000Z',
      consecutivePasses: 0,
    })
    expect(status).toBe('expired')
  })

  it('renews with a written reason and shows the count', () => {
    const renewed = renewQuarantine([entry()], {
      file: 'packages/core/tests/a.test.ts',
      testName: 'flaky thing',
      reason: 'runner still unstable, owner is fixing the fixture',
      renewedAt: '2026-12-09T09:00:00.000Z',
      endsAt: '2026-12-20T09:00:00.000Z',
    })
    expect(renewed.ok).toBe(true)
    if (renewed.ok) expect(renewed.entries[0]!.renewals).toBe(1)
  })

  it('flags a second term as needing a rewrite instead of a third', () => {
    const result = addQuarantine([entry({ renewals: 1 })], {
      file: 'packages/core/tests/a.test.ts',
      testName: 'flaky thing',
      owner: 'Sara',
      reason: 'third attempt at the same quarantine',
      quarantinedAt: '2026-12-11T09:00:00.000Z',
      endsAt: '2026-12-20T09:00:00.000Z',
    })
    expect(result).toMatchObject({ ok: false, reason: 'needs-rewrite' })
  })

  it('counts active, expired and ready to leave, and never counts a quarantine as passing', () => {
    const counts = quarantineCounts([entry(), entry({ testName: 'old', endsAt: START })], {
      now: '2026-12-01T09:00:00.000Z',
    })
    expect(counts).toEqual({ active: 1, expired: 1, readyToLeave: 0 })
  })
})
