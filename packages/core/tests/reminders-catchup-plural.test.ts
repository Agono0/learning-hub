/**
 * The reminder catch-up badge in every Arabic plural category (RMD-005, FMT-002).
 *
 * Arabic has six categories, so a count that lands in the wrong one reads as broken Arabic, and a
 * count passed as a preformatted string is worse: Number('٤') is NaN, the category silently falls
 * to `other`, and the placeholder itself can reach the screen. The card therefore passes the raw
 * number for the category and a separately formatted string for the digits, and these tests pin
 * both halves.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator, formatNumber } from '../src'

/** The catalog wraps every interpolated value in FSI/PDI for Arabic (src/i18n/isolate.ts); these cases assert the wrapped form. */
const iso = (value: string | number) => `\u2068${value}\u2069`

const ar = createTranslator('ar')
const en = createTranslator('en')

const arBadge = (count: number) =>
  ar.t('l13b.catchup.count', { count, countText: formatNumber(count, 'ar', undefined, 'latn') })

const enBadge = (count: number) =>
  en.t('l13b.catchup.count', { count, countText: formatNumber(count, 'en', undefined, 'latn') })

/** No ICU syntax survives: no braces, no bare #, no key name on screen. */
const clean = (text: string) => {
  expect(text).not.toMatch(/[{}]/)
  expect(text).not.toContain('#')
  expect(text).not.toContain('l13b.')
  expect(text.trim()).not.toBe('')
}

describe('catch-up badge, Arabic', () => {
  it('zero', () => {
    expect(arBadge(0)).toBe('لم يفت أي تذكير')
    clean(arBadge(0))
  })

  it('one', () => {
    expect(arBadge(1)).toBe('تذكير واحد فائت')
    clean(arBadge(1))
  })

  it('two', () => {
    expect(arBadge(2)).toBe('تذكيران فائتان')
    clean(arBadge(2))
  })

  it('few', () => {
    expect(arBadge(4)).toBe(`${iso(4)} تذكيرات فائتة`)
    expect(arBadge(10)).toBe(`${iso(10)} تذكيرات فائتة`)
    clean(arBadge(4))
  })

  it('many', () => {
    expect(arBadge(11)).toBe(`${iso(11)} تذكيرًا فائتًا`)
    expect(arBadge(99)).toBe(`${iso(99)} تذكيرًا فائتًا`)
    clean(arBadge(11))
  })

  it('other', () => {
    expect(arBadge(100)).toBe(`${iso(100)} تذكير فائت`)
    clean(arBadge(100))
  })

  it('keeps the counted noun first and the digits Latin', () => {
    expect(arBadge(4)).toMatch(/^\u2068\d+\u2069 تذكيرات فائتة$/)
  })

  it('takes the digits from the formatted string, not from #', () => {
    // A caller that wants Arabic-Indic digits can supply them without touching the category.
    expect(ar.t('l13b.catchup.count', { count: 4, countText: '٤' })).toBe(
      `${iso('٤')} تذكيرات فائتة`,
    )
  })

  it('a preformatted count alone is the trap this avoids', () => {
    // Passing the string as the count does not select a category: the renderer falls back to the
    // `other` form and leaves the figure out rather than throwing (#5891). The card never does
    // this; it passes countText alongside a numeric count.
    // A preformatted count still cannot select a category, but it no longer throws: the reader
    // gets the sentence without the figure (#5891).
    const out = ar.t('l13b.catchup.count', { count: '٤' as unknown as number })
    expect(out.trim().length).toBeGreaterThan(0)
    expect(out).not.toMatch(/NaN|\{count\}|#/)
  })
})

describe('catch-up badge, English', () => {
  it('zero', () => {
    expect(enBadge(0)).toBe('No reminders came due')
    clean(enBadge(0))
  })

  it('one', () => {
    expect(enBadge(1)).toBe('1 reminder came due')
    clean(enBadge(1))
  })

  it('other', () => {
    expect(enBadge(4)).toBe('4 reminders came due')
    expect(enBadge(100)).toBe('100 reminders came due')
    clean(enBadge(100))
  })
})
