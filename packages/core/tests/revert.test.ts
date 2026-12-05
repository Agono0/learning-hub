/** @file packages/core/tests/revert.test.ts — undoing a risky change before it sticks (BIN-003). */
import { describe, expect, it } from 'vitest'
import {
  REVERT_EXTEND_MS,
  REVERT_WINDOW_MS,
  confirmRevert,
  countdownText,
  extendRevert,
  openRevertWindow,
  secondsLeft,
  shouldRevert,
} from '../src/state/revert'

describe('a fifteen second revert window', () => {
  it('reverts at 15000 ms when nobody confirms', () => {
    const window = openRevertWindow(0)
    expect(REVERT_WINDOW_MS).toBe(15000)
    expect(shouldRevert(window, 14999)).toBe(false)
    expect(shouldRevert(window, 15000)).toBe(true)
  })

  it('keeps the change when it is confirmed at 14999 ms', () => {
    const window = confirmRevert(openRevertWindow(0))
    expect(shouldRevert(window, 14999)).toBe(false)
    expect(shouldRevert(window, 60000)).toBe(false)
  })

  it('counts down in words, never below zero', () => {
    const window = openRevertWindow(0)
    expect(secondsLeft(window, 0)).toBe(15)
    expect(countdownText(window, 14000)).toEqual({
      key: 'a16.state.revertCountdown',
      params: { seconds: 1 },
    })
    expect(secondsLeft(window, 20000)).toBe(0)
  })
})

describe('extending the window', () => {
  it('adds five seconds, twice at most', () => {
    let window = openRevertWindow(0)
    window = extendRevert(window, 14000)
    expect(window.deadline).toBe(15000 + REVERT_EXTEND_MS)
    window = extendRevert(window, 19000)
    expect(window.extensions).toBe(2)
    const third = extendRevert(window, 24000)
    expect(third.deadline).toBe(window.deadline)
  })

  it('does not extend a confirmed change', () => {
    const window = confirmRevert(openRevertWindow(0))
    expect(extendRevert(window, 1000).deadline).toBe(window.deadline)
  })
})
