import { describe, expect, it } from 'vitest'
import { SCENE_LOW_BATTERY_LEVEL, scenePowerState } from '../src/ambient/power'

describe('scene power state (AMB-002.4)', () => {
  it('keeps painting while the tab is visible and the battery is fine', () => {
    expect(scenePowerState({ tabVisible: true, batteryLevel: 0.8, charging: false })).toEqual({
      paused: false,
      reason: null,
    })
  })

  it('pauses in a hidden tab, whatever the battery says', () => {
    expect(scenePowerState({ tabVisible: false, batteryLevel: 0.9, charging: true })).toEqual({
      paused: true,
      reason: 'tab-hidden',
    })
  })

  it('pauses on a low battery that is not charging', () => {
    expect(scenePowerState({ tabVisible: true, batteryLevel: 0.1, charging: false })).toEqual({
      paused: true,
      reason: 'low-battery',
    })
  })

  it('keeps painting on a low battery while it charges', () => {
    expect(scenePowerState({ tabVisible: true, batteryLevel: 0.1, charging: true })).toEqual({
      paused: false,
      reason: null,
    })
  })

  it('treats the threshold itself as low', () => {
    expect(
      scenePowerState({ tabVisible: true, batteryLevel: SCENE_LOW_BATTERY_LEVEL, charging: false }),
    ).toEqual({ paused: true, reason: 'low-battery' })
  })

  it('keeps painting when the browser exposes no battery at all', () => {
    expect(scenePowerState({ tabVisible: true })).toEqual({ paused: false, reason: null })
    expect(scenePowerState({ tabVisible: true, batteryLevel: null, charging: null })).toEqual({
      paused: false,
      reason: null,
    })
  })

  it('ignores a nonsense battery reading instead of guessing', () => {
    expect(scenePowerState({ tabVisible: true, batteryLevel: Number.NaN })).toEqual({
      paused: false,
      reason: null,
    })
  })
})
