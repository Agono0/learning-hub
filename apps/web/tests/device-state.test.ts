/**
 * @file apps/web/tests/device-state.test.ts
 * @description The device state the app may read, and when (spec 16.17 BTH-001).
 *
 * The cases follow the rules in order: unknown is a value of its own, a reading is taken at most once
 * a minute and on foreground, the values are never stored or sent, a failed reading changes nothing,
 * and the line shows only when a rule is acting.
 */

import { describe, expect, it } from 'vitest'
import {
  DEVICE_STATE_MIN_INTERVAL_MS,
  DEVICE_STATE_PERSISTED,
  DEVICE_STATE_SENT,
  UNKNOWN_DEVICE_STATE,
  isUnknown,
  mergeReading,
  shouldReadDeviceState,
  showsDeviceLine,
  type DeviceState,
} from '@/platform/device-state'

const low: DeviceState = { level: 9, charging: false, thermal: 'nominal' }

describe('BTH-001 reading the device state', () => {
  it('keeps unknown separate from every real value', () => {
    expect(UNKNOWN_DEVICE_STATE).toEqual({ level: null, charging: null, thermal: 'unknown' })
    expect(isUnknown(null)).toBe(true)
    expect(isUnknown(0)).toBe(false)
    expect(isUnknown(false)).toBe(false)
  })

  it('reads on foreground, and at most once a minute otherwise', () => {
    expect(DEVICE_STATE_MIN_INTERVAL_MS).toBe(60_000)
    expect(shouldReadDeviceState(1_000, 2_000, true)).toBe(true)
    expect(shouldReadDeviceState(1_000, 2_000, false)).toBe(false)
    expect(shouldReadDeviceState(1_000, 61_000, false)).toBe(true)
    expect(shouldReadDeviceState(null, 2_000, false)).toBe(true)
  })

  it('never stores or sends the values', () => {
    expect(DEVICE_STATE_PERSISTED).toBe(false)
    expect(DEVICE_STATE_SENT).toBe(false)
  })

  it('leaves the previous state in place when a reading fails', () => {
    expect(mergeReading(low, null)).toBe(low)
    expect(mergeReading(low, UNKNOWN_DEVICE_STATE)).toEqual(UNKNOWN_DEVICE_STATE)
  })

  it('shows a line only when a rule is acting', () => {
    expect(showsDeviceLine(low)).toBe(true)
    expect(showsDeviceLine({ level: 9, charging: true, thermal: 'nominal' })).toBe(false)
    expect(showsDeviceLine({ level: 80, charging: false, thermal: 'critical' })).toBe(true)
    expect(showsDeviceLine(UNKNOWN_DEVICE_STATE)).toBe(false)
  })
})
