/** Time of day as a scene hint (spec 08 file 30, AMB-3001). */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_BOUNDARIES,
  affectsSession,
  boundariesValid,
  correctsDeviceTime,
  sceneVariant,
  timeOfDayIsLocal,
  windowChangeTransition,
  windowFor,
} from '../src/focus/clock/day-windows'

describe('the windows', () => {
  it('splits the day at the default boundaries', () => {
    expect(DEFAULT_BOUNDARIES).toEqual({ morning: 5, afternoon: 12, evening: 17, night: 21 })
    expect(windowFor(6)).toBe('morning')
    expect(windowFor(13)).toBe('afternoon')
    expect(windowFor(19)).toBe('evening')
    expect(windowFor(23)).toBe('night')
    expect(windowFor(3)).toBe('night')
  })

  it('follows the user boundaries, including one past midnight', () => {
    const custom = { morning: 6, afternoon: 13, evening: 18, night: 22 }
    expect(windowFor(12, custom)).toBe('morning')
    expect(windowFor(22, custom)).toBe('night')
    expect(windowFor(2, custom)).toBe('night')
  })

  it('refuses boundaries that repeat or fall outside a day', () => {
    expect(boundariesValid({ morning: 5, afternoon: 12, evening: 17, night: 21 })).toBe(true)
    expect(boundariesValid({ morning: 5, afternoon: 5, evening: 17, night: 21 })).toBe(false)
    expect(boundariesValid({ morning: 5, afternoon: 24, evening: 17, night: 21 })).toBe(false)
  })
})

describe('what it touches', () => {
  it('only changes a scene that declares variants', () => {
    expect(sceneVariant(true, 'evening')).toBe('evening')
    expect(sceneVariant(false, 'evening')).toBeNull()
  })

  it('changes with the standard transition', () => {
    expect(windowChangeTransition()).toBe('crossfade')
  })

  it('stays local, never corrects the device and never touches the session', () => {
    expect(timeOfDayIsLocal()).toBe(true)
    expect(correctsDeviceTime()).toBe(false)
    expect(affectsSession()).toBe(false)
  })
})
