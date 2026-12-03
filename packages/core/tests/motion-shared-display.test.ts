/** Motion in shared and public spaces (spec 08 file 28, AMB-2805). */
import { describe, expect, it } from 'vitest'
import {
  activityMotionAllowed,
  brightnessChangeAllowed,
  countdownChangesAllowed,
  effectAllowed,
  motionFor,
  restoreTiming,
  settingsKey,
} from '../src/motion/shared-display'

describe('display modes', () => {
  it('uses the lowest motion on a shared display and a still frame in public', () => {
    expect(motionFor('personal')).toBe('normal')
    expect(motionFor('shared')).toBe('lowest')
    expect(motionFor('public')).toBe('still')
  })

  it('never flashes or strobes on a shared display', () => {
    expect(effectAllowed('fade')).toBe(true)
    expect(effectAllowed('flash')).toBe(false)
    expect(effectAllowed('strobe')).toBe(false)
    expect(effectAllowed('strobe', 'personal')).toBe(true)
  })

  it('allows at most one brightness change a second', () => {
    expect(brightnessChangeAllowed(1)).toBe(true)
    expect(brightnessChangeAllowed(2)).toBe(false)
    expect(brightnessChangeAllowed(0)).toBe(false)
    expect(brightnessChangeAllowed(4, 'personal')).toBe(true)
  })

  it('changes a countdown at most once a minute', () => {
    expect(countdownChangesAllowed(1)).toBe(true)
    expect(countdownChangesAllowed(6)).toBe(false)
  })
})

describe('storage and restoration', () => {
  it('stores motion settings with the display', () => {
    expect(settingsKey('hall-tv')).toBe('display:hall-tv:motion')
  })

  it('restores normal motion at the next scene change', () => {
    expect(restoreTiming()).toBe('next-scene-change')
  })

  it('never moves in response to a person on a shared display', () => {
    expect(activityMotionAllowed('personal')).toBe(true)
    expect(activityMotionAllowed('shared')).toBe(false)
    expect(activityMotionAllowed('public')).toBe(false)
  })
})
