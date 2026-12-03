/**
 * @file packages/core/tests/battery-rule.test.ts
 * @description What the app stops doing on a low battery (spec 16.17 BTH-002).
 *
 * The cases follow the rules in order: the threshold and its bounds, the work that pauses, the work
 * that never pauses, and the reader's ability to resume anyway.
 */

import { describe, expect, it } from 'vitest'
import {
  ALWAYS_WORKS,
  LOW_BATTERY_THRESHOLD,
  PAUSED_ON_LOW_BATTERY,
  THRESHOLD_MAX,
  THRESHOLD_MIN,
  batteryRule,
  clampThreshold,
  keepsWorkingWhileLow,
} from '../src/device/battery'

describe('BTH-002 low battery behaviour', () => {
  it('reduces work at the threshold, unplugged', () => {
    expect(LOW_BATTERY_THRESHOLD).toBe(15)
    expect(batteryRule({ level: 15, charging: false }).reduced).toBe(true)
    expect(batteryRule({ level: 16, charging: false }).reduced).toBe(false)
  })

  it('does nothing while charging, whatever the level', () => {
    const rule = batteryRule({ level: 3, charging: true })
    expect(rule.reduced).toBe(false)
    expect(rule.reason).toBe('charging')
    expect(rule.paused).toEqual([])
  })

  it('does nothing when the platform will not say', () => {
    expect(batteryRule({ level: null, charging: false }).reason).toBe('unknown')
    expect(batteryRule({ level: 9, charging: null }).reduced).toBe(false)
  })

  it('keeps the threshold inside the bounds the spec allows', () => {
    expect(THRESHOLD_MIN).toBe(10)
    expect(THRESHOLD_MAX).toBe(30)
    expect(clampThreshold(5)).toBe(10)
    expect(clampThreshold(40)).toBe(30)
    expect(clampThreshold(20)).toBe(20)
    expect(batteryRule({ level: 18, charging: false }, 20).reduced).toBe(true)
  })

  it('pauses only the work nobody is waiting for', () => {
    const rule = batteryRule({ level: 8, charging: false })
    expect(rule.reason).toBe('low')
    expect(rule.paused).toEqual(PAUSED_ON_LOW_BATTERY)
    expect(PAUSED_ON_LOW_BATTERY).toContain('background_sync')
    expect(PAUSED_ON_LOW_BATTERY).toContain('prefetch')
    expect(PAUSED_ON_LOW_BATTERY).toContain('thumbnail_generation')
    expect(PAUSED_ON_LOW_BATTERY).toContain('widget_refresh')
  })

  it('keeps reading, ink, capture, review and offline working', () => {
    for (const work of ALWAYS_WORKS) expect(keepsWorkingWhileLow(work)).toBe(true)
    expect(keepsWorkingWhileLow('prefetch')).toBe(false)
  })

  it('always lets the reader resume the paused work', () => {
    expect(batteryRule({ level: 1, charging: false }).resumable).toBe(true)
  })
})
