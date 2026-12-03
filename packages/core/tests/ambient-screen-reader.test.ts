import { describe, expect, it } from 'vitest'
import {
  ANNOUNCE_INTERVALS,
  LANDMARKS,
  MIXER_STEP_PERCENT,
  controlLabel,
  intervalMs,
  screenReaderPlan,
  startAnnouncement,
  volumeAnnouncement,
} from '../src/ambient/screen-reader'

describe('screen reader use of the immersive screen (AMB-700)', () => {
  it('exposes four landmarks in order and hides decorative layers', () => {
    expect(LANDMARKS).toEqual(['timer', 'task', 'mixer', 'scene-controls'])
    const plan = screenReaderPlan({ quiet: false, interval: 'off' })
    expect(plan.landmarks).toHaveLength(4)
    expect(plan.hideDecorative).toBe(true)
  })

  it('announces at the interval the user chose', () => {
    expect(ANNOUNCE_INTERVALS).toEqual(['off', 'five-minutes', 'one-minute', 'both'])
    expect(intervalMs('off', false)).toBeNull()
    expect(intervalMs('five-minutes', false)).toBe(300_000)
    expect(intervalMs('one-minute', false)).toBe(60_000)
    expect(intervalMs('both', false)).toBe(60_000)
  })

  it('keeps quiet scene mode to timer events only', () => {
    const quiet = screenReaderPlan({ quiet: true, interval: 'both' })
    expect(quiet.quiet).toBe(true)
    expect(quiet.announceIntervalMs).toBe(60_000)
    expect(screenReaderPlan({ quiet: true, interval: 'off' }).announceIntervalMs).toBeNull()
  })

  it('gives every control a label and a state', () => {
    expect(controlLabel('mute', 'off')).toEqual({ label: 'ambient.control.mute', state: 'off' })
    expect(controlLabel('pause', null).state).toBeNull()
  })

  it('announces mixer volume in steps of five percent', () => {
    expect(MIXER_STEP_PERCENT).toBe(5)
    expect(volumeAnnouncement(0.52).percent).toBe(50)
    expect(volumeAnnouncement(0.53).percent).toBe(55)
    expect(volumeAnnouncement(-1).percent).toBe(0)
    expect(volumeAnnouncement(2).percent).toBe(100)
    expect(volumeAnnouncement(0.5).key).toBe('ambient.mixer.volume-50')
  })

  it('announces the scene name and block length once at the start', () => {
    expect(startAnnouncement('Rain room', 25)).toEqual({
      key: 'ambient.announce.start',
      sceneName: 'Rain room',
      blockMinutes: 25,
    })
  })
})
