import { describe, expect, it } from 'vitest'
import {
  advance,
  idleTimerState,
  progress01,
  startBreak,
  startFocus,
} from '@learning-hub/core/focus-timer'
import { cancelSettlement } from '../src/lib/timer-settle'

const T0 = new Date('2026-01-01T10:00:00Z')
const at = (min: number) => new Date(T0.getTime() + min * 60_000)

function focusing(sessionId: number | null) {
  const s = startFocus(idleTimerState(), { plannedMinutes: 25 }, T0)
  return { ...s, serverSessionId: sessionId }
}

describe('cancelSettlement', () => {
  it('settles a cancelled focus block with the minutes actually spent', () => {
    expect(cancelSettlement(focusing(7), at(10))).toEqual({ sessionId: 7, actualMinutes: 10 })
  })

  it('owes nothing without a server session', () => {
    expect(cancelSettlement(focusing(null), at(10))).toBeNull()
  })

  it('does not re-settle a completed session when cancelling during the break', () => {
    const done = advance(focusing(7), at(25)).state
    expect(done.phase).toBe('breaking')
    expect(cancelSettlement(done, at(27))).toBeNull()
  })

  it('owes nothing while awaiting a manual break', () => {
    const s = { ...focusing(7), autoBreak: false }
    const done = advance(s, at(25)).state
    expect(done.phase).toBe('awaiting_break')
    expect(cancelSettlement(done, at(26))).toBeNull()
  })
})

describe('break progress', () => {
  it('measures the break against the break length, not the focus length', () => {
    const done = advance(focusing(7), at(25)).state
    // 5 minute break (default), 2.5 minutes in -> half.
    expect(progress01(done, new Date(at(25).getTime() + 150_000))).toBeCloseTo(0.5, 2)
  })

  it('startBreak from awaiting_break begins a measured break', () => {
    const s = { ...focusing(7), autoBreak: false }
    const waiting = advance(s, at(25)).state
    const brk = startBreak(waiting, at(26))
    expect(brk.phase).toBe('breaking')
    expect(progress01(brk, at(26))).toBe(0)
  })
})
