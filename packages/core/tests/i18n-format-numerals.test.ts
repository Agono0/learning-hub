import { describe, expect, it } from 'vitest'
import {
  formatClockMinute,
  formatDate,
  formatElapsed,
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
  it('resolves latn to Western digits, arab and auto to the reader’s own digits', () => {
    expect(resolveNumberingSystem('ar', 'auto')).toBe('arab')
    expect(resolveNumberingSystem('ar')).toBe('arab')
    expect(resolveNumberingSystem('en', 'latn')).toBe('latn')
    expect(resolveNumberingSystem('en', 'arab')).toBe('arab')
    expect(resolveNumberingSystem('en', 'nonsense')).toBe('latn')
    expect(withNumberingSystem('ar', 'arab')).toBe('ar-u-nu-arab')
    expect(isNumeralPreference('arab')).toBe(true)
    expect(isNumeralPreference('x')).toBe(false)
  })

  it('sends auto through the locale, and an explicit preference still wins', () => {
    // auto is the registry default, so this is the state of a reader who never opened the setting.
    expect(resolveNumberingSystem('ar-EG', 'auto')).toBe('arab')
    expect(resolveNumberingSystem('ar-EG')).toBe('arab')
    // Bare `ar` is the app's Arabic locale, and CLDR gives it Western digits; auto does not.
    expect(resolveNumberingSystem('ar', 'auto')).toBe('arab')
    expect(resolveNumberingSystem('ar')).toBe('arab')
    expect(resolveNumberingSystem('en', 'auto')).toBe('latn')
    // An explicit choice beats the locale in both directions.
    expect(resolveNumberingSystem('ar-EG', 'latn')).toBe('latn')
    expect(resolveNumberingSystem('en', 'arab')).toBe('arab')
    // Garbage is still latn, not "follow the locale".
    expect(resolveNumberingSystem('ar-EG', 'nonsense')).toBe('latn')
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

  it('formats numbers in the digits of the reader with no preference given', () => {
    // No preference is the registry default, 'auto': English keeps Western digits, Arabic gets
    // Arabic-Indic. Before this, both came out Western and the default state of the product was
    // Latin digits on every Arabic screen.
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

  it('auto matches the no-preference output, latn overrides it back to Western digits', () => {
    expect(formatNumber(12345.6, 'ar', undefined, 'auto')).toBe(formatNumber(12345.6, 'ar'))
    expect(formatMinutes(95, 'ar', 'auto')).toBe('١:٣٥')
    expect(formatDate(d, 'ar', undefined, 'auto')).toBe(formatDate(d, 'ar'))
    expect(formatNumber(12345.6, 'ar', undefined, 'latn')).toBe('12,345.6')
    expect(formatMinutes(95, 'ar', 'latn')).toBe('1:35')
    expect(formatDate(d, 'ar', undefined, 'latn')).toBe('15 يناير 2026')
  })

  it('arab renders Arabic-Indic digits for numbers, minutes, dates and Hijri dates', () => {
    expect(formatNumber(12345.6, 'ar', { maximumFractionDigits: 1 }, 'arab')).toBe('١٢٬٣٤٥٫٦')
    expect(formatMinutes(95, 'en', 'arab')).toBe('١:٣٥')
    expect(formatDate(d, 'ar', { calendar: 'islamic-umalqura' }, 'arab')).toBe('٢٦ رجب ١٤٤٧ هـ')
    expect(formatDate(d, 'en', undefined, 'arab')).toContain('٢٠٢٦')
    expect(formatTime(d, 'en', undefined, 'arab')).toContain('٠٩')
  })
})

describe('clock formatting (spec 13.11: a clock time is a quantity)', () => {
  it('writes a minute of the day in the reader digits, padding included', () => {
    expect(formatClockMinute(0, 'en', 'latn')).toBe('00:00')
    expect(formatClockMinute(9 * 60 + 5, 'en', 'latn')).toBe('09:05')
    expect(formatClockMinute(18 * 60 + 30, 'en', 'latn')).toBe('18:30')
    expect(formatClockMinute(18 * 60 + 30, 'ar', 'arab')).toBe('١٨:٣٠')
    // The pad is the reader's own zero. `padStart(2, '0')` wrote this one as "١٨:0٥": one figure
    // in two numbering systems, which is what the hand-built clock strings did on every screen.
    expect(formatClockMinute(18 * 60 + 5, 'ar', 'arab')).toBe('١٨:٠٥')
    expect(formatClockMinute(0, 'ar', 'arab')).toBe('٠٠:٠٠')
    // auto is the registry default and follows the Arabic reader; an explicit value wins both ways.
    expect(formatClockMinute(18 * 60 + 30, 'ar')).toBe('١٨:٣٠')
    expect(formatClockMinute(18 * 60 + 30, 'ar', 'latn')).toBe('18:30')
    expect(formatClockMinute(18 * 60 + 30, 'en', 'arab')).toBe('١٨:٣٠')
  })

  it('keeps the end of the day at 24:00 and a missing value as one dash', () => {
    expect(formatClockMinute(24 * 60, 'en', 'latn')).toBe('24:00')
    expect(formatClockMinute(1441, 'en', 'latn')).toBe('24:00')
    expect(formatClockMinute(-5, 'en', 'latn')).toBe('00:00')
    expect(formatClockMinute(Number.NaN, 'en', 'latn')).toBe('\u2014')
    // A duration in minutes pads its own digits: 65 minutes used to read "١:0٥".
    expect(formatMinutes(65, 'ar', 'arab')).toBe('١:٠٥')
    expect(formatMinutes(65, 'en', 'latn')).toBe('1:05')
  })

  it('writes an elapsed timer as mm:ss, or h:mm:ss past an hour, in the reader digits', () => {
    expect(formatElapsed(25 * 60, 'en', 'latn')).toBe('25:00')
    expect(formatElapsed(25 * 60, 'ar', 'arab')).toBe('٢٥:٠٠')
    expect(formatElapsed(65, 'en', 'latn')).toBe('01:05')
    expect(formatElapsed(65, 'ar', 'arab')).toBe('٠١:٠٥')
    expect(formatElapsed(3661, 'en', 'latn')).toBe('1:01:01')
    expect(formatElapsed(3661, 'ar', 'arab')).toBe('١:٠١:٠١')
    // A countdown that reads m:ss by design keeps its shape and still takes the reader's digits.
    expect(formatElapsed(65, 'en', 'latn', { padMinutes: false })).toBe('1:05')
    expect(formatElapsed(65, 'ar', 'arab', { padMinutes: false })).toBe('١:٠٥')
    expect(formatElapsed(Number.NaN, 'en', 'latn')).toBe('\u2014')
  })
})
