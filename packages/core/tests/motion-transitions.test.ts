/** Scene transitions (spec 08 file 28, AMB-2802). */
import { describe, expect, it } from 'vitest'
import {
  CROSSFADE_MS,
  TRANSITION_BLOCKS_INPUT,
  interruptTransition,
  needsNeutralFrame,
  transitionKindAllowed,
  transitionPlan,
} from '../src/motion/transitions'

describe('kind and duration', () => {
  it('crossfades over 600 ms by default', () => {
    expect(transitionPlan({ reducedMotion: false, lowBattery: false })).toEqual({
      kind: 'crossfade',
      durationMs: CROSSFADE_MS,
    })
    expect(CROSSFADE_MS).toBe(600)
  })

  it('refuses slide, zoom, flash and strobe', () => {
    expect(transitionKindAllowed('crossfade')).toBe(true)
    for (const kind of ['slide', 'zoom', 'flash', 'strobe'] as const) {
      expect(transitionKindAllowed(kind)).toBe(false)
    }
  })

  it('passes a wide brightness jump through a neutral frame', () => {
    expect(needsNeutralFrame(0.9, 0.2)).toBe(true)
    expect(needsNeutralFrame(0.5, 0.6)).toBe(false)
  })
})

describe('interrupt and device state', () => {
  it('starts the new change from the blended state', () => {
    expect(interruptTransition(0.35)).toEqual({ from: 0.35, durationMs: CROSSFADE_MS })
    expect(interruptTransition(1.4)).toEqual({ from: 1, durationMs: CROSSFADE_MS })
  })

  it('is instant under reduced motion and deferred on a low battery', () => {
    expect(transitionPlan({ reducedMotion: true, lowBattery: false }).kind).toBe('instant')
    expect(transitionPlan({ reducedMotion: false, lowBattery: true }).kind).toBe('defer')
  })

  it('never blocks input', () => {
    expect(TRANSITION_BLOCKS_INPUT).toBe(false)
  })
})
