import { describe, expect, it } from 'vitest'
import {
  CLOCK_JUMP_THRESHOLD_MS,
  CLOCK_SIZE,
  clockFontPx,
  clockJumped,
  clockLocale,
  clockSettingsSchema,
  clockUpdateCadenceMs,
  formatClock,
} from '../src/ambient/clock'

const instant = new Date('2026-12-01T21:30:15Z')

describe('ambient clock (AMB-1102)', () => {
  it('defaults to a 24 hour clock, a short date and no seconds', () => {
    const settings = clockSettingsSchema.parse({})
    expect(settings.hourFormat).toBe('h24')
    expect(settings.dateStyle).toBe('short')
    expect(settings.seconds).toBe(false)
    expect(settings.zoneLabel).toBe(false)
    expect(settings.calendar).toBe('gregory')
    expect(clockUpdateCadenceMs(settings)).toBe(60_000)
    expect(clockUpdateCadenceMs({ seconds: true })).toBe(1_000)
  })

  it('attaches the numbering system without dropping an existing locale extension', () => {
    expect(clockLocale('en-GB', 'locale')).toBe('en-GB')
    expect(clockLocale('ar-EG', 'arab')).toBe('ar-EG-u-nu-arab')
    expect(clockLocale('ar-EG-u-ca-islamic', 'latn')).toBe('ar-EG-u-ca-islamic-nu-latn')
  })

  it('formats Arabic-Indic digits without mixing in Latin ones', () => {
    const settings = clockSettingsSchema.parse({ numerals: 'arab', hourFormat: 'h12' })
    const out = formatClock(instant, settings, 'ar-EG', 'Africa/Cairo')
    const arabicDigits = /[\u0660-\u0669]/
    expect(arabicDigits.test(out.time)).toBe(true)
    expect(/[0-9]/.test(out.time)).toBe(false)
    expect(out.date).not.toBeNull()
    expect(/[0-9]/.test(out.date as string)).toBe(false)
  })

  it('lets the calendar choice win over the locale default', () => {
    const gregorian = formatClock(instant, clockSettingsSchema.parse({}), 'en-US', 'UTC')
    const hijri = formatClock(
      instant,
      clockSettingsSchema.parse({ calendar: 'islamic-umalqura' }),
      'en-US',
      'UTC',
    )
    expect(hijri.date).not.toBe(gregorian.date)
  })

  it('hides the date when the user asks for none', () => {
    const out = formatClock(
      instant,
      clockSettingsSchema.parse({ dateStyle: 'none' }),
      'en-GB',
      'UTC',
    )
    expect(out.date).toBeNull()
    expect(out.zone).toBeNull()
  })

  it('scales between a 40 px floor and a 240 px ceiling', () => {
    expect(clockFontPx(320)).toBe(CLOCK_SIZE.minPx)
    expect(clockFontPx(1_000)).toBe(120)
    expect(clockFontPx(4_000)).toBe(CLOCK_SIZE.maxPx)
    expect(clockFontPx(0)).toBe(CLOCK_SIZE.minPx)
  })

  it('marks a clock jump so the screen redraws without animating', () => {
    expect(clockJumped(0, 60_000)).toBe(false)
    expect(clockJumped(0, CLOCK_JUMP_THRESHOLD_MS + 1)).toBe(true)
    expect(clockJumped(CLOCK_JUMP_THRESHOLD_MS + 1, 0)).toBe(true)
  })
})
