/** Switching a layer during a session (AMB-202). */
import { describe, expect, it } from 'vitest'
import {
  LAYER_FADE_MS,
  MIN_SWITCH_INTERVAL_MS,
  RESUME_WINDOW_MS,
  accepted,
  affectsTimerOrDimming,
  afterQuickReenable,
  otherLayersAffected,
  persistence,
  switchLayer,
} from '../src/audio/layering/layer-switch'

describe('AMB-202 layer switching', () => {
  it('fades in and out over 800 ms without stopping the node', () => {
    expect(switchLayer({ on: true, currentGain: 0, targetGain: 0.3 })).toEqual({
      from: 0,
      to: 0.3,
      ms: LAYER_FADE_MS,
      stopsNodeImmediately: false,
    })
    const off = switchLayer({ on: false, currentGain: 0.3, targetGain: 0 })
    expect(off.to).toBe(0)
    expect(off.stopsNodeImmediately).toBe(false)
  })

  it('leaves the rest of the mix untouched and never touches the timer', () => {
    expect(otherLayersAffected()).toBe(false)
    expect(affectsTimerOrDimming()).toBe(false)
  })

  it('continues from where it was when re-enabled quickly', () => {
    expect(afterQuickReenable({ offForMs: RESUME_WINDOW_MS - 1, positionMs: 4000 })).toEqual({
      restarts: false,
      positionMs: 4000,
    })
    expect(afterQuickReenable({ offForMs: RESUME_WINDOW_MS + 1, positionMs: 4000 })).toEqual({
      restarts: true,
      positionMs: 0,
    })
  })

  it('processes at most one change per second', () => {
    expect(accepted(MIN_SWITCH_INTERVAL_MS)).toBe(true)
    expect(accepted(MIN_SWITCH_INTERVAL_MS - 1)).toBe(false)
  })

  it('remembers the change for the session unless saved', () => {
    expect(persistence({ savedAsDefault: false })).toBe('session')
    expect(persistence({ savedAsDefault: true })).toBe('default')
  })
})
