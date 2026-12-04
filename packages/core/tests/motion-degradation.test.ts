/** Motion on a low power device (spec 08 file 28, AMB-2804). */
import { describe, expect, it } from 'vitest'
import {
  DEGRADATION_ORDER,
  audioAfterDegrade,
  degradeOnMiss,
  degradationNote,
  keepsComposition,
  sessionReset,
  shouldNotify,
  stillFrameErrors,
} from '../src/motion/degradation'

describe('degradation order', () => {
  it('drops layers, then the rate, then goes still', () => {
    expect(DEGRADATION_ORDER).toEqual(['full', 'reduced-layers', 'low-fps', 'still'])
    let state = sessionReset()
    state = degradeOnMiss(state, true)
    expect(state.level).toBe('reduced-layers')
    state = degradeOnMiss(state, true)
    expect(state.level).toBe('low-fps')
    state = degradeOnMiss(state, true)
    expect(state.level).toBe('still')
  })

  it('does not move on a single slow frame', () => {
    expect(degradeOnMiss(sessionReset(), false).level).toBe('full')
  })

  it('stays at the last step instead of running past it', () => {
    let state = sessionReset()
    for (let i = 0; i < 10; i++) state = degradeOnMiss(state, true)
    expect(state.level).toBe('still')
  })

  it('starts a new session at full motion', () => {
    expect(sessionReset()).toEqual({ level: 'full', notified: false })
  })
})

describe('what a degraded scene keeps', () => {
  it('keeps its colours and composition', () => {
    expect(keepsComposition('reduced-layers')).toBe(true)
    expect(keepsComposition('still')).toBe(true)
    expect(keepsComposition('full')).toBe(false)
  })

  it('leaves the sound alone', () => {
    expect(audioAfterDegrade()).toBe('unchanged')
  })

  it('needs a declared still frame to be reviewed', () => {
    expect(stillFrameErrors({ stillFrame: { index: 2 } })).toEqual([])
    expect(stillFrameErrors({})).toEqual(['scene must declare a still frame'])
    expect(stillFrameErrors({ stillFrame: { index: -1 } })).toHaveLength(1)
  })
})

describe('the note', () => {
  it('is one line and says nothing about the device', () => {
    expect(degradationNote()).toBe('Motion reduced to keep the session smooth.')
    expect(degradationNote()).not.toMatch(/battery|phone|device/i)
  })

  it('is shown once per session', () => {
    const degraded = degradeOnMiss(sessionReset(), true)
    expect(shouldNotify(degraded)).toBe(false)
    expect(shouldNotify({ level: 'still', notified: false })).toBe(true)
    expect(shouldNotify(sessionReset())).toBe(false)
  })
})
