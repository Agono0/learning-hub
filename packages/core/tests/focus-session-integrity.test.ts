import { describe, expect, it } from 'vitest'
import {
  excludedFromLeague,
  leagueSeconds,
  manualEditAudit,
  recordedDayKeys,
  streakLength,
} from '../src/focus/session-integrity'

const before = { startedAt: '2026-03-01T09:00:00+02:00', endedAt: '2026-03-01T10:00:00+02:00' }
const after = { startedAt: '2026-03-01T09:00:00+02:00', endedAt: '2026-03-01T10:20:00+02:00' }

describe('manualEditAudit (STS-003.3)', () => {
  it('keeps the before and after values and never earns league points', () => {
    const audit = manualEditAudit({
      sessionId: 's1',
      editedAt: '2026-03-02T08:00:00+02:00',
      before,
      after,
      reason: 'timer left running',
    })
    expect(audit.before).toEqual(before)
    expect(audit.after).toEqual(after)
    expect(audit.reason).toBe('timer left running')
    expect(audit.excludedFromLeague).toBe(true)
    expect(audit.source).toBe('manual')
  })

  it('copies the snapshots instead of aliasing them', () => {
    const source = { ...before }
    const audit = manualEditAudit({
      sessionId: 's1',
      editedAt: '2026-03-02T08:00:00+02:00',
      before: source,
      after,
    })
    source.endedAt = '2026-03-01T11:00:00+02:00'
    expect(audit.before.endedAt).toBe('2026-03-01T10:00:00+02:00')
    expect(audit.reason).toBeUndefined()
  })

  it('excludes only the edited session from league seconds', () => {
    const audits = [
      manualEditAudit({
        sessionId: 's1',
        editedAt: '2026-03-02T08:00:00+02:00',
        before,
        after,
      }),
    ]
    expect(excludedFromLeague(audits, 's1')).toBe(true)
    expect(excludedFromLeague(audits, 's2')).toBe(false)
    expect(
      leagueSeconds(
        [
          { id: 's1', seconds: 3600 },
          { id: 's2', seconds: 1800 },
        ],
        audits,
      ),
    ).toBe(1800)
  })
})

describe('recordedDayKeys (STS-003.2)', () => {
  it('reads each day in the zone the session was recorded in', () => {
    const days = recordedDayKeys([
      { id: 'a', startedAt: '2026-03-01T23:30:00+02:00', endedAt: '2026-03-02T00:20:00+02:00' },
      { id: 'b', startedAt: '2026-03-02T09:00:00+02:00', endedAt: '2026-03-02T10:00:00+02:00' },
    ])
    expect(days).toEqual([
      { id: 'a', day: '2026-03-01' },
      { id: 'b', day: '2026-03-02' },
    ])
  })

  it('leaves out a record whose zone cannot be known instead of guessing', () => {
    expect(
      recordedDayKeys([
        { id: 'c', startedAt: '2026-03-01T09:00:00Z', endedAt: '2026-03-01T10:00:00Z' },
      ]),
    ).toEqual([])
  })

  it('keeps a streak across a move between zones', () => {
    // Same learner, two zones: the days still run one after another.
    const days = recordedDayKeys([
      { id: 'a', startedAt: '2026-03-01T20:00:00+02:00', endedAt: '2026-03-01T21:00:00+02:00' },
      { id: 'b', startedAt: '2026-03-02T20:00:00-05:00', endedAt: '2026-03-02T21:00:00-05:00' },
      { id: 'c', startedAt: '2026-03-03T20:00:00+01:00', endedAt: '2026-03-03T21:00:00+01:00' },
    ])
    expect(
      streakLength(
        days.map((d) => d.day),
        '2026-03-03',
      ),
    ).toBe(3)
  })
})

describe('streakLength', () => {
  it('counts back from today and stops at the first missing day', () => {
    expect(streakLength(['2026-03-03', '2026-03-02'], '2026-03-03')).toBe(2)
    expect(streakLength(['2026-03-01'], '2026-03-03')).toBe(0)
    expect(streakLength([], '2026-03-03')).toBe(0)
  })

  it('crosses a month boundary', () => {
    expect(streakLength(['2026-02-28', '2026-03-01'], '2026-03-01')).toBe(2)
  })
})
