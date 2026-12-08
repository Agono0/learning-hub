/** A clock on the ambient screen (spec 08 file 30, AMB-3000). */
import { describe, expect, it } from 'vitest'
import {
  CLOCK_FORMATS,
  CLOCK_UPDATE_SECONDS,
  clockFormat,
  clockSource,
  clockText,
  defaultClockFormat,
  digitsFor,
  secondsHandAllowed,
  showsRemainingTime,
} from '../src/focus/clock/clock-display'

const at = (hours: number, minutes: number) => new Date(2026, 11, 2, hours, minutes, 0)

describe('the setting', () => {
  it('is off by default and offers three formats', () => {
    expect(defaultClockFormat()).toBe('off')
    expect(CLOCK_FORMATS).toEqual(['off', 'analogue', 'digital-24', 'digital-12'])
  })

  it('follows the workspace language unless the device overrides it', () => {
    expect(clockFormat(null, 'digital-24')).toBe('digital-24')
    expect(clockFormat('digital-12', 'digital-24')).toBe('digital-12')
  })

  it('keeps the user numeral preference', () => {
    expect(digitsFor('arabic')).toBe('arabic')
    expect(digitsFor('latin')).toBe('latin')
  })
})

describe('reading the device', () => {
  it('reads the device time and names no zone', () => {
    expect(clockSource()).toBe('device')
  })

  it('shows 24 hour and 12 hour text', () => {
    expect(clockText(at(9, 5), 'digital-24', 'en', 'latin')).toBe('09:05')
    expect(clockText(at(21, 30), 'digital-24', 'en', 'latin')).toBe('21:30')
    expect(clockText(at(21, 30), 'digital-12', 'en', 'latin')).toBe('9:30')
    expect(clockText(at(0, 30), 'digital-12', 'en', 'latin')).toBe('12:30')
  })

  it('writes the reader digits, and keeps the 12 hour hour unpadded', () => {
    expect(clockText(at(9, 5), 'digital-24', 'ar', 'arabic')).toBe('\u0660\u0669:\u0660\u0665')
    expect(clockText(at(21, 30), 'digital-12', 'ar', 'arabic')).toBe('\u0669:\u0663\u0660')
    expect(clockText(at(21, 30), 'digital-12', 'ar', 'latin')).toBe('9:30')
  })

  it('shows nothing when the device time is unavailable or the clock is off', () => {
    expect(clockText(null, 'digital-24', 'en', 'latin')).toBeNull()
    expect(clockText(at(9, 5), 'off', 'en', 'latin')).toBeNull()
  })
})

describe('what it is not', () => {
  it('never shows remaining time', () => {
    expect(showsRemainingTime()).toBe(false)
  })

  it('updates once a minute, with a seconds hand only if chosen', () => {
    expect(CLOCK_UPDATE_SECONDS).toBe(60)
    expect(secondsHandAllowed(false)).toBe(false)
    expect(secondsHandAllowed(true)).toBe(true)
  })
})
