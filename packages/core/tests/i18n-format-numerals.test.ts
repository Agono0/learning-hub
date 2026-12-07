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
  it('resolves auto to the Arabic screen digits, and an explicit choice both ways', () => {
    // `auto` is the registry default, so this is what a reader who never opened the setting gets:
    // Arabic-Indic digits on an Arabic screen, Latin digits everywhere else.
    expect(resolveNumberingSystem('ar', 'auto')).toBe('arab')
    expect(resolveNumberingSystem('ar')).toBe('arab')
    expect(resolveNumberingSystem('ar', 'latn')).toBe('latn')
    expect(resolveNumberingSystem('en', 'auto')).toBe('latn')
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

  it('keeps each formatter words and separators, in the screen digits', () => {
    const num = { maximumFractionDigits: 1 }
    expect(formatNumber(12345.6, 'en', num)).toBe('12,345.6')
    expect(formatNumber(12345.6, 'ar', num)).toBe('١٢٬٣٤٥٫٦')
    expect(formatMinutes(95, 'en')).toBe('1:35')
    expect(formatMinutes(95, 'ar')).toBe('١:٣٥')
    expect(formatDate(d, 'en')).toBe('January 15, 2026')
    expect(formatDate(d, 'ar')).toBe('١٥ يناير ٢٠٢٦')
    expect(formatDate(d, 'en', { calendar: 'islamic-umalqura' })).toBe('Rajab 26, 1447 AH')
    expect(formatDate(d, 'ar', { calendar: 'islamic-umalqura' })).toBe('٢٦ رجب ١٤٤٧ هـ')
    expect(spaced(formatTime(d, 'en'))).toBe('09:30 AM')
    expect(spaced(formatTime(d, 'ar'))).toBe('٠٩:٣٠ ص')
  })

  it('accepts the dateStyle and timeStyle presets next to the calendar', () => {
    // Intl refuses a style preset beside year/month/day, so the style must replace them.
    expect(formatDate(d, 'en', { dateStyle: 'medium' })).toBe('Jan 15, 2026')
    expect(formatDate(d, 'en', { dateStyle: 'medium', calendar: 'gregory' })).toBe('Jan 15, 2026')
    expect(spaced(formatTime(d, 'en', { timeStyle: 'short' }))).toBe('9:30 AM')
    expect(spaced(formatTime(d, 'en', { timeStyle: 'short', calendar: 'gregory' }))).toBe('9:30 AM')
  })

  it('auto matches the no-preference output, and latn overrides it on an Arabic screen', () => {
    expect(formatNumber(12345.6, 'ar', undefined, 'auto')).toBe(formatNumber(12345.6, 'ar'))
    expect(formatDate(d, 'ar', undefined, 'auto')).toBe(formatDate(d, 'ar'))
    expect(formatNumber(12345.6, 'ar', undefined, 'latn')).toBe('12,345.6')
    expect(formatMinutes(95, 'ar', 'latn')).toBe('1:35')
    expect(formatDate(d, 'ar', undefined, 'latn')).toBe('15 يناير 2026')
  })

  it('takes the digits of the locale for auto, not a fixed answer', () => {
    // The shipped Arabic locale is `ar`; `ar-EG` is the case a locale lookup would have answered
    // differently, and the two agree because auto means Arabic-Indic on Arabic either way.
    expect(resolveNumberingSystem('ar-EG', 'auto')).toBe('arab')
    expect(resolveNumberingSystem('ar-EG', 'latn')).toBe('latn')
    expect(formatNumber(1234, 'ar-EG', undefined, 'auto')).toBe('١٬٢٣٤')
  })

  it('arab renders Arabic-Indic digits for numbers, minutes, dates and Hijri dates', () => {
    expect(formatNumber(12345.6, 'ar', { maximumFractionDigits: 1 }, 'arab')).toBe('١٢٬٣٤٥٫٦')
    expect(formatMinutes(95, 'en', 'arab')).toBe('١:٣٥')
    expect(formatDate(d, 'ar', { calendar: 'islamic-umalqura' }, 'arab')).toBe('٢٦ رجب ١٤٤٧ هـ')
    expect(formatDate(d, 'en', undefined, 'arab')).toContain('٢٠٢٦')
    expect(formatTime(d, 'en', undefined, 'arab')).toContain('٠٩')
  })
})
