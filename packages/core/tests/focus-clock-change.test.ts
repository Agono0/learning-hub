/** When the device clock changes (spec 08 file 30, AMB-3003). */
import { describe, expect, it } from 'vitest'
import {
  JUMP_NOTE_MINUTES,
  discardOnJump,
  displayedHour,
  jumpNote,
  recordZone,
  timerAfterBackwardJump,
  timerSeconds,
  windowsAfterJump,
} from '../src/focus/clock/clock-change'

describe('the timer and the clock', () => {
  it('takes elapsed time from the monotonic clock', () => {
    expect(timerSeconds(1500, 9999)).toBe(1500)
  })

  it('lets the displayed clock jump with the wall clock', () => {
    expect(displayedHour(new Date(2026, 11, 2, 14, 0, 0))).toBe(14)
  })

  it('never makes the timer negative or longer after a backward jump', () => {
    expect(timerAfterBackwardJump(1200)).toBe(1200)
    expect(timerAfterBackwardJump(-5)).toBe(0)
  })
})

describe('the record', () => {
  it('notes a jump over two minutes, without a cause', () => {
    expect(JUMP_NOTE_MINUTES).toBe(2)
    expect(jumpNote(1)).toBeNull()
    const note = jumpNote(-9)
    expect(note?.kind).toBe('note')
    expect(note?.text).toBe('The device clock changed during this session.')
  })

  it('keeps the start zone for timestamps', () => {
    expect(recordZone('Africa/Cairo')).toBe('Africa/Cairo')
  })

  it('re-evaluates the window once and discards nothing', () => {
    expect(windowsAfterJump()).toEqual({ reevaluate: true, maxChanges: 1 })
    expect(discardOnJump()).toBe(false)
  })
})
