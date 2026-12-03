import { describe, expect, it } from 'vitest'
import {
  KEEP_AWAKE_IDLE_LIMIT_MS,
  keepAwakeActive,
  keepAwakeState,
  keepAwakeStateKey,
  keepAwakeStateParams,
} from '../src/reading/keep-awake'

describe('keeping the screen on', () => {
  it('is off until asked for', () => {
    expect(keepAwakeActive({})).toBe(false)
    expect(keepAwakeState({})).toBe('off')
  })

  it('is held while the reader is reading', () => {
    expect(keepAwakeActive({ enabled: true, foreground: true, idleMs: 1000 })).toBe(true)
    expect(keepAwakeState({ enabled: true, foreground: true })).toBe('held')
  })

  it('releases when the reader leaves', () => {
    expect(keepAwakeActive({ enabled: true, foreground: false })).toBe(false)
    expect(keepAwakeState({ enabled: true, foreground: false })).toBe('released-away')
  })

  it('respects low power mode', () => {
    expect(keepAwakeActive({ enabled: true, foreground: true, lowPowerMode: true })).toBe(false)
    expect(keepAwakeState({ enabled: true, foreground: true, lowPowerMode: true })).toBe(
      'released-low-power',
    )
  })

  it('releases after thirty idle minutes', () => {
    expect(keepAwakeActive({ enabled: true, idleMs: KEEP_AWAKE_IDLE_LIMIT_MS })).toBe(false)
    expect(keepAwakeState({ enabled: true, idleMs: KEEP_AWAKE_IDLE_LIMIT_MS })).toBe(
      'released-idle',
    )
    expect(keepAwakeActive({ enabled: true, idleMs: KEEP_AWAKE_IDLE_LIMIT_MS - 1 })).toBe(true)
  })

  it('names each state for the switch', () => {
    expect(keepAwakeStateKey('held')).toBe('l6.reader.keepAwake.held')
    expect(keepAwakeStateKey('released-idle')).toBe('l6.reader.keepAwake.released-idle')
  })
})

describe('the idle message names its limit as a value, not in the sentence', () => {
  it('passes the idle limit in minutes for the idle state only', () => {
    expect(keepAwakeStateParams('released-idle')).toEqual({ minutes: 30 })
    expect(keepAwakeStateParams('held')).toBeUndefined()
  })
})
