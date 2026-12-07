import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatMinutes,
  formatNumber,
  formatTime,
  isNumeralPreference,
  resolveNumberingSystem,
  withNumberingSystem,
} from '../src/i18n/index'

const d = new Date(2026, 0, 15, 9, 30)
/** Intl may use a no-break space between the number and the unit. */
const spaced = (s: string) => s.replace(/\s/g, ' ')

describe('numeral preference (LAN-006)', () => {
  it('resolves auto and latn to Western digits, arab to Arabic-Indic', () => {
    expect(resolveNumberingSystem('ar', 'auto')).toBe('latn')
    expect(resolveNumberingSystem('ar')).toBe('latn')
    expect(resolveNumberingSystem('en', 'latn')).toBe('latn')
    expect(resolveNumberingSystem('en', 'arab')).toBe('arab')
    expect(resolveNumberingSystem('en', 'nonsense')).toBe('latn')
    expect(withNumberingSystem('ar', 'arab')).toBe('ar-u-nu-arab')
    expect(isNumeralPreference('arab')).toBe(true)
    expect(isNumeralPreference('x')).toBe(false)
  })

  it('falls back to the default locale when the locale has not resolved yet (#5121)', () => {
    // A stored setting that is still loading hands these formatters `undefined`. Interpolating it
    // built `undefined-u-nu-latn`, which Intl rejects with a RangeError that blanks the surface.
    expect(withNumberingSystem(undefined as unknown as string)).toBe('en-u-nu-latn')
    expect(withNumberingSystem('')).toBe('en-u-nu-latn')
    expect(withNumberingSystem('undefined')).toBe('en-u-nu-latn')
    expect(withNumberingSystem('   ', 'arab')).toBe('en-u-nu-arab')
    expect(formatNumber(1234, undefined as unknown as string)).toBe('1,234')
    expect(formatDate(d, undefined as unknown as string)).toBe('January 15, 2026')
    // `und` would resolve the extension away, so it is not the fallback.
    expect(new Intl.NumberFormat('und-u-nu-arab').resolvedOptions().numberingSystem).toBe('latn')
  })

  it('keeps the output recorded from the previous formatters when no preference is given', () => {
    const num = { maximumFractionDigits: 1 }
    expect(formatNumber(12345.6, 'en', num)).toBe('12,345.6')
    expect(formatNumber(12345.6, 'ar', num)).toBe('12,345.6')
    expect(formatMinutes(95, 'en')).toBe('1:35')
    expect(formatMinutes(95, 'ar')).toBe('1:35')
    expect(formatDate(d, 'en')).toBe('January 15, 2026')
    expect(formatDate(d, 'ar')).toBe('15 يناير 2026')
    expect(formatDate(d, 'en', { calendar: 'islamic-umalqura' })).toBe('Rajab 26, 1447 AH')
    expect(formatDate(d, 'ar', { calendar: 'islamic-umalqura' })).toBe('26 رجب 1447 هـ')
    expect(spaced(formatTime(d, 'en'))).toBe('09:30 AM')
    expect(spaced(formatTime(d, 'ar'))).toBe('09:30 ص')
  })

  it('accepts the dateStyle and timeStyle presets next to the calendar', () => {
    // Intl refuses a style preset beside year/month/day, so the style must replace them.
    expect(formatDate(d, 'en', { dateStyle: 'medium' })).toBe('Jan 15, 2026')
    expect(formatDate(d, 'en', { dateStyle: 'medium', calendar: 'gregory' })).toBe('Jan 15, 2026')
    expect(spaced(formatTime(d, 'en', { timeStyle: 'short' }))).toBe('9:30 AM')
    expect(spaced(formatTime(d, 'en', { timeStyle: 'short', calendar: 'gregory' }))).toBe('9:30 AM')
  })

  it('auto and latn match the no-preference output', () => {
    for (const pref of ['auto', 'latn']) {
      expect(formatNumber(12345.6, 'ar', undefined, pref)).toBe(formatNumber(12345.6, 'ar'))
      expect(formatMinutes(95, 'ar', pref)).toBe('1:35')
      expect(formatDate(d, 'ar', undefined, pref)).toBe(formatDate(d, 'ar'))
    }
  })

  it('arab renders Arabic-Indic digits for numbers, minutes, dates and Hijri dates', () => {
    expect(formatNumber(12345.6, 'ar', { maximumFractionDigits: 1 }, 'arab')).toBe('١٢٬٣٤٥٫٦')
    expect(formatMinutes(95, 'en', 'arab')).toBe('١:٣٥')
    expect(formatDate(d, 'ar', { calendar: 'islamic-umalqura' }, 'arab')).toBe('٢٦ رجب ١٤٤٧ هـ')
    expect(formatDate(d, 'en', undefined, 'arab')).toContain('٢٠٢٦')
    expect(formatTime(d, 'en', undefined, 'arab')).toContain('٠٩')
  })
})
