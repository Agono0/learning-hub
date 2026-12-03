/** A break the session actually takes (AMB-2500). */
import { describe, expect, it } from 'vitest'
import {
  INTERVAL_CHOICES,
  LENGTH_CHOICES,
  disablingAppliesAt,
  dimsScene,
  endsOnItsOwn,
  records,
  resume,
  startBreak,
} from '../src/focus/breaks/break-state'

const fixed = startBreak({ sessionSeconds: 600, lengthMinutes: 5, keepSound: true })

describe('AMB-2500 break state', () => {
  it('offers the stated intervals and lengths', () => {
    expect([...INTERVAL_CHOICES]).toEqual([20, 30, 45, 60, 90])
    expect([...LENGTH_CHOICES]).toEqual([3, 5, 10])
  })

  it('pauses the timer and dims the scene', () => {
    expect(fixed.timerPaused).toBe(true)
    expect(fixed.scene).toBe('break')
    expect(dimsScene()).toBe('break-scene')
    expect(fixed.soundscape).toBe('quiet')
    expect(startBreak({ sessionSeconds: 0, lengthMinutes: 5, keepSound: false }).soundscape).toBe(
      'stopped',
    )
  })

  it('counts down a fixed break and never ends an open one', () => {
    expect(endsOnItsOwn(fixed)).toBe(false)
    expect(endsOnItsOwn({ ...fixed, remainingSeconds: 0 })).toBe(true)
    expect(
      endsOnItsOwn(startBreak({ sessionSeconds: 0, lengthMinutes: null, keepSound: false })),
    ).toBe(false)
  })

  it('resumes to the exact position and the previous scene', () => {
    expect(resume({ ...fixed, breakSeconds: 120 })).toEqual({
      sessionSeconds: 600,
      scene: 'previous',
      audioRampMs: 400,
      breakSeconds: 120,
    })
  })

  it('records break time apart from session time', () => {
    expect(records({ ...fixed, breakSeconds: 300 })).toEqual({
      sessionSeconds: 600,
      breakSeconds: 300,
    })
  })

  it('applies a disable at the next boundary', () => {
    expect(disablingAppliesAt()).toBe('next-boundary')
  })
})
