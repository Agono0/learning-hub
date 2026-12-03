import { describe, expect, it } from 'vitest'
import {
  COLLAPSE_PRIORITY,
  TOUCH_TARGET_MIN_PT,
  barrelButtonMapping,
  breakpointTestOffsets,
  castingUsesPlatformMechanism,
  customDisplayMode,
  foldTransitionLosesState,
  hingeLayoutForced,
  orientationLockedSurfaces,
  pointerModeTargets,
  relayoutOn,
  rotationInterruptsTransfer,
  stylusPressureApplies,
  tvInScope,
} from '../src/platform-large-screen'

describe('foldables and rotation', () => {
  it('preserves state and never forces hinge layouts (PLAT-610)', () => {
    expect(foldTransitionLosesState()).toBe(false)
    expect(hingeLayoutForced()).toBe(false)
  })

  it('locks only media capture and never interrupts transfers (PLAT-611)', () => {
    expect(orientationLockedSurfaces()).toEqual(['media-capture'])
    expect(rotationInterruptsTransfer()).toBe(false)
  })
})

describe('breakpoints and input', () => {
  it('collapses secondary panels first and tests at +-1px (PLAT-612)', () => {
    expect(COLLAPSE_PRIORITY[0]).toBe('secondary-panels')
    expect(COLLAPSE_PRIORITY[2]).toBe('primary-content')
    expect(breakpointTestOffsets()).toEqual([-1, 0, 1])
  })

  it('scopes stylus pressure and maps barrel buttons per platform (PLAT-613)', () => {
    expect(stylusPressureApplies(true)).toBe(true)
    expect(stylusPressureApplies(false)).toBe(false)
    expect(barrelButtonMapping()).toBe('platform-convention')
  })

  it('adds no custom display mode and returns to 44pt touch targets (PLAT-614, PLAT-615)', () => {
    expect(customDisplayMode()).toBe(false)
    expect(TOUCH_TARGET_MIN_PT).toBe(44)
    expect(pointerModeTargets(true)).toBe('pointer-fine')
    expect(pointerModeTargets(false)).toBe('touch-first-44pt')
  })

  it('keeps TV out of scope and relayouts incrementally (PLAT-616, PLAT-617)', () => {
    expect(tvInScope()).toBe(false)
    expect(castingUsesPlatformMechanism()).toBe(true)
    expect(relayoutOn(false)).toBe('incremental')
    expect(relayoutOn(true)).toBe('full')
  })
})
