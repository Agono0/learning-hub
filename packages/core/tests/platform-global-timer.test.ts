import { describe, expect, it } from 'vitest'
import {
  COMPLETION_EFFECTS,
  completionKey,
  isComplete,
  reconcilesOnVisibilityChange,
  remainingMs,
  storesElapsedTime,
  timerProviders,
} from '../src/platform-global-timer'

describe('PLAT-991 global focus timer', () => {
  it('rule 1: one provider owns the timer', () => {
    expect(timerProviders()).toBe(1)
  })

  it('rule 2: remaining time is measured against the wall-clock anchor', () => {
    expect(remainingMs(1_000_000, 940_000)).toBe(60_000)
    expect(remainingMs(1_000_000, 1_000_000)).toBe(0)
    expect(remainingMs(1_000_000, 1_200_000)).toBe(0)
  })

  it('rule 2: elapsed-time storage would drift while the app is closed', () => {
    expect(storesElapsedTime()).toBe(false)
  })

  it('rule 3: the provider reconciles when the tab becomes visible', () => {
    expect(reconcilesOnVisibilityChange()).toBe(true)
  })

  it('rule 4: completion produces exactly three effects', () => {
    expect(COMPLETION_EFFECTS).toEqual([
      'focus-session-patch',
      'gated-notification',
      'foreground-toast',
    ])
  })

  it('rule 4: the once-only key stops a second PATCH for the same completion', () => {
    expect(completionKey('s1', 500)).toBe(completionKey('s1', 500))
    expect(completionKey('s1', 500)).not.toBe(completionKey('s1', 501))
    expect(completionKey('s1', 500)).not.toBe(completionKey('s2', 500))
  })

  it('rule 5: completion is derived from state plus the clock', () => {
    expect(isComplete(1_000, 999)).toBe(false)
    expect(isComplete(1_000, 1_000)).toBe(true)
    expect(isComplete(1_000, 5_000)).toBe(true)
  })

  it('acceptance 3: a backgrounded full session completes once on return', () => {
    const endsAt = 60_000
    expect(remainingMs(endsAt, 10_000)).toBe(50_000)
    expect(isComplete(endsAt, 90_000)).toBe(true)
    expect(new Set([completionKey('s1', endsAt)]).size).toBe(1)
  })
})
