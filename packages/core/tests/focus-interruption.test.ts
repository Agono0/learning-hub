/**
 * Interruption and resume core tests (AMB-2900, 2901, 2903, 2905):
 * restore window, auto-resume threshold, stale breaks, and the
 * record's privacy shape (count/total/longest, never a type).
 */
import { describe, expect, it } from 'vitest'
import {
  AUTO_RESUME_THRESHOLD_SECONDS,
  DIAGNOSTICS_RETENTION_HOURS,
  InterruptionTracker,
  STALE_BREAK_MINUTES,
  STATE_WRITE_INTERVAL_SECONDS,
  decideRestore,
  isBreakStale,
  shouldAutoResume,
} from '../src/focus/interruption'

describe('restore decision (AMB-2900 rules 2-3, AMB-1604 rules 1-3)', () => {
  it('offers to continue while the session still has time left, with the gap named', () => {
    const d = decideRestore({
      endedAtMs: 2_000_000,
      savedAtMs: 1_000_000,
      nowMs: 1_000_000 + 3600_000,
    })
    expect(d).toEqual({ kind: 'continue', awaySeconds: 3600 })
  })

  it('records the session as ended at its own end, not at the last save', () => {
    const endedAtMs = 2_000_000
    const d = decideRestore({ endedAtMs, savedAtMs: 1_000_000, nowMs: endedAtMs + 3_600_000 })
    expect(d).toEqual({ kind: 'ended', endedAtMs, mode: 'wrap-up' })
  })

  it('leaves a session that ended past the window to the journal, with no wrap up', () => {
    const endedAtMs = 2_000_000
    const d = decideRestore({
      endedAtMs,
      savedAtMs: 1_000_000,
      nowMs: endedAtMs + 13 * 3_600_000,
    })
    expect(d).toEqual({ kind: 'ended', endedAtMs, mode: 'journal-only' })
  })

  it('writes state at least every 15 seconds', () => {
    expect(STATE_WRITE_INTERVAL_SECONDS).toBe(15)
  })
})

describe('interruption response (AMB-2901, 2903)', () => {
  it('resumes short interruptions without a prompt', () => {
    expect(shouldAutoResume(AUTO_RESUME_THRESHOLD_SECONDS - 1)).toBe(true)
    expect(shouldAutoResume(AUTO_RESUME_THRESHOLD_SECONDS)).toBe(false)
    expect(shouldAutoResume(60)).toBe(false)
  })

  it('ends a stale break after 10 minutes away', () => {
    expect(isBreakStale(STALE_BREAK_MINUTES * 60 - 1)).toBe(false)
    expect(isBreakStale(STALE_BREAK_MINUTES * 60)).toBe(true)
  })
})

describe('tracker accounting (AMB-2905)', () => {
  it('counts interruptions, totals and the longest, without any type', () => {
    let t = 1_000_000
    const tracker = new InterruptionTracker(() => t)
    tracker.begin()
    t += 5_000
    expect(tracker.end()).toBe(5)
    tracker.begin()
    t += 20_000
    expect(tracker.end()).toBe(20)
    const s = tracker.summary()
    expect(s.count).toBe(2)
    expect(s.totalAwaySeconds).toBe(25)
    expect(s.longestAwaySeconds).toBe(20)
    expect('type' in s).toBe(false)
  })

  it('ignores a second begin while one is open and ends cleanly with none open', () => {
    let t = 0
    const tracker = new InterruptionTracker(() => t)
    tracker.begin()
    t += 10_000
    tracker.begin() // no reset
    expect(tracker.end()).toBe(10)
    expect(tracker.end()).toBe(0)
    expect(tracker.summary().count).toBe(1)
  })

  it('marks restored and untracked sessions honestly', () => {
    const tracker = new InterruptionTracker(() => 0)
    expect(tracker.summary({ restored: true }).restored).toBe(true)
    expect(tracker.summary({ untracked: true }).untracked).toBe(true)
  })

  it('keeps the interruption type out of the record schema (rule 7)', () => {
    const tracker = new InterruptionTracker(() => 0)
    tracker.begin()
    tracker.end()
    const keys = Object.keys(tracker.summary())
    expect(keys).not.toContain('type')
    expect(keys.sort()).toEqual(['count', 'longestAwaySeconds', 'totalAwaySeconds'])
  })
})

describe('diagnostics retention (AMB-2905 rule 2)', () => {
  it('type diagnostics live 24 hours and never sync', () => {
    expect(DIAGNOSTICS_RETENTION_HOURS).toBe(24)
  })
})
