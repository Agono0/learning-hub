import { describe, expect, it } from 'vitest'
import {
  advance,
  idleTimerState,
  progress01,
  startBreak,
  startFocus,
} from '@learning-hub/core/focus-timer'
import { cancelSettlement, createStartLatch, leakCounts } from '../src/lib/timer-settle'
import { pauseTimer, addTimerLeak } from '@learning-hub/core/focus-timer'

const T0 = new Date('2026-01-01T10:00:00Z')
const at = (min: number) => new Date(T0.getTime() + min * 60_000)

function focusing(sessionId: number | null) {
  const s = startFocus(idleTimerState(), { plannedMinutes: 25 }, T0)
  return { ...s, serverSessionId: sessionId }
}

describe('cancelSettlement', () => {
  it('settles a cancelled focus block with the minutes actually spent', () => {
    expect(cancelSettlement(focusing(7), at(10))).toEqual({ sessionId: 7, actualMinutes: 10, leaks: 0 })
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

describe('cancelSettlement leaks', () => {
  it('carries the tab switches counted in the block', () => {
    const s = addTimerLeak(addTimerLeak(focusing(7)))
    expect(cancelSettlement(s, at(10))).toEqual({ sessionId: 7, actualMinutes: 10, leaks: 2 })
  })

  it('settles a paused focus block like a running one', () => {
    const paused = pauseTimer(focusing(7), at(10))
    expect(cancelSettlement(paused, at(20))).toEqual({ sessionId: 7, actualMinutes: 10, leaks: 0 })
  })
})

describe('a replacing start and a cancel agree on the row', () => {
  // `start` over a running block and `cancel` both call cancelSettlement on the state they end, so
  // for every phase they owe the server the same thing.
  it('owes minutes for a running or paused focus block, nothing for a break or an idle timer', () => {
    const running = focusing(7)
    const brk = advance(focusing(7), at(25)).state
    expect(cancelSettlement(running, at(5))).not.toBeNull()
    expect(cancelSettlement(pauseTimer(running, at(5)), at(9))).not.toBeNull()
    expect(cancelSettlement(brk, at(26))).toBeNull()
    expect(cancelSettlement(idleTimerState(), at(1))).toBeNull()
  })
})

describe('leakCounts', () => {
  it('counts during a focus block and while paused inside one', () => {
    expect(leakCounts(focusing(7))).toBe(true)
    expect(leakCounts(pauseTimer(focusing(7), at(5)))).toBe(true)
  })

  it('does not count during a break, a paused break, awaiting a break, or idle', () => {
    const brk = advance(focusing(7), at(25)).state
    expect(brk.phase).toBe('breaking')
    expect(leakCounts(brk)).toBe(false)
    expect(leakCounts(pauseTimer(brk, at(26)))).toBe(false)
    const waiting = advance({ ...focusing(7), autoBreak: false }, at(25)).state
    expect(leakCounts(waiting)).toBe(false)
    expect(leakCounts(idleTimerState())).toBe(false)
  })
})

describe('createStartLatch', () => {
  it('lets one start in and refuses a second until the first leaves', () => {
    const latch = createStartLatch()
    expect(latch.tryEnter()).toBe(true)
    expect(latch.held).toBe(true)
    expect(latch.tryEnter()).toBe(false)
    latch.leave()
    expect(latch.held).toBe(false)
    expect(latch.tryEnter()).toBe(true)
  })

  it('turns a double press into one request', async () => {
    const latch = createStartLatch()
    let posts = 0
    const press = async () => {
      if (!latch.tryEnter()) return
      try {
        posts += 1
        await Promise.resolve()
      } finally {
        latch.leave()
      }
    }
    await Promise.all([press(), press()])
    expect(posts).toBe(1)
    await press()
    expect(posts).toBe(2)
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
