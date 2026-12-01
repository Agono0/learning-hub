/**
 * @file packages/core/tests/thermal-rule.test.ts
 * @description What the app drops when the device is hot (spec 16.17 BTH-003).
 *
 * The cases follow the rules in order: unknown draws the full path, fair starts the simplified one,
 * serious pauses the heavy work and says so, and critical does not get worse than serious.
 */

import { describe, expect, it } from 'vitest'
import { PAUSED_UNDER_PRESSURE, needsSimplifiedRender, thermalRule } from '../src/device/thermal'

describe('BTH-003 thermal pressure', () => {
  it('draws the full path when the platform does not say, and when the device is fine', () => {
    expect(thermalRule('unknown')).toEqual({ simplified: false, paused: [], saysSo: false })
    expect(thermalRule('nominal')).toEqual({ simplified: false, paused: [], saysSo: false })
  })

  it('starts the simplified path at fair, without pausing anything yet', () => {
    const rule = thermalRule('fair')
    expect(rule.simplified).toBe(true)
    expect(rule.paused).toEqual([])
    expect(rule.saysSo).toBe(false)
  })

  it('pauses the heavy work under serious pressure and says so once', () => {
    const rule = thermalRule('serious')
    expect(rule.simplified).toBe(true)
    expect(rule.paused).toEqual(PAUSED_UNDER_PRESSURE)
    expect(rule.saysSo).toBe(true)
    expect(PAUSED_UNDER_PRESSURE).toContain('ink_animation')
  })

  it('does not get worse than serious at critical', () => {
    expect(thermalRule('critical')).toEqual(thermalRule('serious'))
  })

  it('answers the one question a drawing surface has', () => {
    expect(needsSimplifiedRender('fair')).toBe(true)
    expect(needsSimplifiedRender('nominal')).toBe(false)
  })
})
