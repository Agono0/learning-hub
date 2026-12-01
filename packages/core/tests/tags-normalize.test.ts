/**
 * Tag normalization and contrast (PGS-050 rules 1, 4 and 7): uniqueness keys
 * fold case and Arabic letter variants without ever truncating non-ASCII
 * names, and a color is refused with the measured ratio when it fails either
 * theme.
 */
import { describe, expect, it } from 'vitest'
import {
  checkTagColor,
  contrastRatio,
  MIN_TAG_CONTRAST,
  normalizeTagName,
  parseHexColor,
  relativeLuminance,
  tagNamesCollide,
} from '../src/tags/normalize'

describe('normalizeTagName', () => {
  it('folds case and collapses whitespace', () => {
    expect(normalizeTagName('  Biology   Notes ')).toBe('biology notes')
    expect(tagNamesCollide('Biology', 'BIOLOGY')).toBe(true)
  })

  it('folds alef variants and alef maksura so Arabic spellings collide', () => {
    expect(tagNamesCollide('أحياء', 'احياء')).toBe(true)
    expect(tagNamesCollide('إشارة', 'اشارة')).toBe(true)
    expect(tagNamesCollide('فتى', 'فتي')).toBe(true)
  })

  it('strips tashkeel and tatweel', () => {
    expect(normalizeTagName('عِلْم')).toBe('علم')
    expect(normalizeTagName('العلــم')).toBe('العلم')
  })

  it('folds teh marbuta to ha and hamza carriers to their base letters', () => {
    expect(tagNamesCollide('مدرسة', 'مدرسه')).toBe(true)
    expect(normalizeTagName('مؤمن')).toBe('مومن')
    expect(normalizeTagName('سئل')).toBe('سيل')
  })

  it('never truncates at the first non-ASCII character (rule 4)', () => {
    const name = 'علم الأحياء الدقيقة'
    // Standalone hamza (ء) is a letter of its own and is kept.
    expect(normalizeTagName(name)).toBe('علم الاحياء الدقيقه')
    expect(normalizeTagName(name).length).toBeGreaterThan(10)
  })

  it('keeps distinct names distinct', () => {
    expect(tagNamesCollide('biology', 'biography')).toBe(false)
    expect(tagNamesCollide('علم', 'عمل')).toBe(false)
  })
})

describe('parseHexColor', () => {
  it('accepts #rgb and #rrggbb case-insensitively', () => {
    expect(parseHexColor('#fff')).toEqual({ r: 255, g: 255, b: 255 })
    expect(parseHexColor('#0B0F1A')).toEqual({ r: 11, g: 15, b: 26 })
  })

  it('rejects non-hex input', () => {
    expect(() => parseHexColor('red')).toThrow()
    expect(() => parseHexColor('#12345')).toThrow()
  })
})

describe('contrastRatio', () => {
  it('is 1:1 for identical colors and 21:1 for black on white', () => {
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0)
  })

  it('matches the WCAG worked example for relative luminance', () => {
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5)
    expect(relativeLuminance('#000000')).toBe(0)
  })
})

describe('checkTagColor', () => {
  it('refuses a deep color that fails the dark theme, with the measured ratio', () => {
    const verdict = checkTagColor('#1a3c8f')
    expect(verdict).toMatchObject({ ok: false, theme: 'dark', minimum: MIN_TAG_CONTRAST })
    if (!verdict.ok) expect(verdict.ratio).toBeLessThan(MIN_TAG_CONTRAST)
  })

  it('passes the app tint against both themes and reports the worst ratio', () => {
    const verdict = checkTagColor('#6366f1')
    expect(verdict.ok).toBe(true)
    if (verdict.ok) expect(verdict.ratio).toBeGreaterThanOrEqual(MIN_TAG_CONTRAST)
  })

  it('refuses a near-white color against the light theme with the measured ratio', () => {
    const verdict = checkTagColor('#fefefe')
    expect(verdict).toMatchObject({ ok: false, theme: 'light', minimum: MIN_TAG_CONTRAST })
    if (!verdict.ok) {
      expect(verdict.ratio).toBeLessThan(MIN_TAG_CONTRAST)
      expect(verdict.ratio).toBeCloseTo(contrastRatio('#fefefe', '#f4f4f4'), 2)
    }
  })

  it('refuses the dark surface color itself against the dark theme', () => {
    const verdict = checkTagColor('#0c0d1b')
    expect(verdict).toMatchObject({ ok: false, theme: 'dark' })
  })

  it('passes mid-spectrum grays that clear both themes', () => {
    expect(checkTagColor('#777777').ok).toBe(true)
  })
})
