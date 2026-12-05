/** AMB-2504 rule 4: break time is capped at 40 percent of session time in the record, the excess is away time. */
import { describe, expect, it } from 'vitest'
import { FocusSession, defaultSessionDraft } from '../src/focus/session'
import { buildSessionRecord } from '../src/focus/session-record'

const seg = [{ startedAt: '2026-12-04T10:00:00.000Z', endedAt: '2026-12-04T10:10:00.000Z' }]
const base = { id: 'r1', segments: seg, plannedMinutes: 25, breaks: 1, localDate: '2026-12-04' }

describe('record away time', () => {
  it('a break inside the cap leaves no away field', () => {
    // 600 s focused + 300 s break: cap is 40% of 900 = 360, so 300 fits.
    expect(buildSessionRecord({ ...base, breakSeconds: 300 })?.awaySeconds).toBeUndefined()
  })
  it('the excess past 40 percent of session time is kept as away seconds', () => {
    // 600 + 900 = 1500 s session, cap 600, so 300 s is away.
    expect(buildSessionRecord({ ...base, breakSeconds: 900 })?.awaySeconds).toBe(300)
  })
  it('no break seconds given (older callers) records nothing', () => {
    expect(buildSessionRecord(base)?.awaySeconds).toBeUndefined()
  })
  it('the session machine passes its break total through', () => {
    let t = 1_000_000
    const now = () => t
    const s = new FocusSession(
      { ...defaultSessionDraft(), countdownSeconds: 0, breakIntervalMin: 0 },
      now,
    )
    s.start()
    t += 120_000
    s.startBreak()
    t += 3_600_000
    const out = s.end({ id: 'r2', localDate: '2026-12-04' })
    // 120 s focused, 3600 s break: cap is 40% of 3720 = 1488, so 2112 s is away.
    expect(out.record?.awaySeconds).toBe(2112)
    expect(out.breakSeconds).toBe(3600)
  })
})
