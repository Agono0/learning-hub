import { describe, expect, it } from 'vitest'
import { CATALOGS, createTranslator } from '@learning-hub/core/i18n/index'
import { intervalParts } from '@learning-hub/core'
import { ar as courseArabic } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social.ar'
import { formatDurationMs, formatIntervalParts, mergeGradedCard } from '../src/lib/interval-label'

const NOW = new Date('2026-12-06T00:00:00.000Z')
const MIN = 60_000
const DAY = 24 * 60 * MIN

function due(ms: number): string {
  return new Date(NOW.getTime() + ms).toISOString()
}

const en = createTranslator('en')
const ar = createTranslator('ar')

function label(locale: 'en' | 'ar', ms: number): string {
  const t = locale === 'en' ? en.t : ar.t
  return formatIntervalParts(intervalParts(due(ms), NOW), t)
}

describe('formatIntervalParts', () => {
  it('keeps the compact symbol in English', () => {
    expect(label('en', 10 * MIN)).toBe('10m')
    expect(label('en', 4 * 60 * MIN)).toBe('4h')
    expect(label('en', 6 * DAY)).toBe('6d')
    expect(label('en', 45 * DAY)).toBe('1.5mo')
    expect(label('en', 30_000)).toBe('<1m')
  })

  it('spells the unit in Arabic rather than printing a Latin letter', () => {
    const three = label('ar', 3 * MIN)
    expect(three).toContain(courseArabic['l9.acc.minutes'])
    expect(three).not.toContain('m')
  })

  it('takes the Arabic plural category for the count', () => {
    expect(label('ar', MIN)).toContain('دقيقة واحدة')
    expect(label('ar', 2 * MIN)).toContain('دقيقتان')
    // 3 is `few` and 11 is `many`: two different forms of the same noun.
    expect(label('ar', 3 * MIN)).toContain(courseArabic['l9.acc.minutes'])
    expect(label('ar', 11 * MIN)).not.toContain(courseArabic['l9.acc.minutes'])
    expect(label('ar', 11 * MIN)).toContain('دقيقة')
  })

  it('spells the under-a-minute case in both locales', () => {
    expect(label('en', 30_000)).toBe('<1m')
    expect(label('ar', 30_000)).toBe('أقل من دقيقة')
  })

  it('uses the right unit word for hours, days, months and years', () => {
    expect(label('ar', 4 * 60 * MIN)).toContain('ساعات')
    expect(label('ar', 6 * DAY)).toContain('أيام')
    expect(label('ar', 45 * DAY)).toContain('شهر')
    expect(label('ar', 730 * DAY)).toContain('سنتان')
  })
})

describe('the plural block beyond what the existing tests reach', () => {
  // The verifier's finding: nothing exercised `other` (100 and above, and fractions) or the
  // numerals preference. `zero` is unreachable on purpose - count is >= 1 or null - so it is not
  // tested here rather than tested as if it were.
  const arArab = createTranslator('ar', CATALOGS, { numerals: 'arab' })
  const arLatn = createTranslator('ar', CATALOGS, { numerals: 'latn' })

  const hundred: Parameters<typeof formatIntervalParts>[0] = { count: 100, unit: 'day', lessThanOne: false }
  const oneAndAHalf: Parameters<typeof formatIntervalParts>[0] = { count: 1.5, unit: 'day', lessThanOne: false }

  it('takes the `other` form for 100, not `few`', () => {
    const out = formatIntervalParts(hundred, arArab.t)
    expect(out).toContain('يوم')
    expect(out).not.toContain('أيام')
  })

  it('writes 100 in Arabic-Indic digits when the reader asked for arab', () => {
    const out = formatIntervalParts(hundred, arArab.t)
    expect(out).toContain('١٠٠')
    expect(out).not.toContain('100')
  })

  it('writes 100 in Latin digits when the reader asked for latn', () => {
    const out = formatIntervalParts(hundred, arLatn.t)
    expect(out).toContain('100')
    expect(out).not.toContain('١٠٠')
  })

  it('takes the `other` form for a fraction, in both numeral preferences', () => {
    const arab = formatIntervalParts(oneAndAHalf, arArab.t)
    const latn = formatIntervalParts(oneAndAHalf, arLatn.t)
    expect(arab).toContain('يوم')
    expect(arab).not.toContain('أيام')
    expect(arab).toMatch(/[١٢٣٤٥٦٧٨٩٠]/)
    expect(latn).toContain('يوم')
    expect(latn).toMatch(/1[.,٫]5/)
  })
})

describe('mergeGradedCard', () => {
  // The requeue defect: the grade response carries the next intervals, and the page took only the
  // next previews, so a requeued card kept the labels it had before the grade.
  const before = { id: 7, previews: { 1: '1m', 2: '10m', 3: '1d', 4: '4d' } as never }
  const nextIntervals = {
    1: { count: 1, unit: 'minute' as const, lessThanOne: false },
    2: { count: 10, unit: 'minute' as const, lessThanOne: false },
  }

  it('takes the next intervals beside the next previews', () => {
    const merged = mergeGradedCard(before, {
      nextPreviews: { 1: '1m', 2: '10m', 3: '2d', 4: '8d' } as never,
      nextIntervals,
    })
    expect(merged.intervals).toEqual(nextIntervals)
    expect(merged.previews).toEqual({ 1: '1m', 2: '10m', 3: '2d', 4: '8d' })
  })

  it('keeps the intervals it had when the response carries none', () => {
    const withIntervals = { ...before, intervals: nextIntervals }
    const merged = mergeGradedCard(withIntervals, { nextPreviews: { 1: '1m' } as never })
    expect(merged.intervals).toEqual(nextIntervals)
  })

  it('lets the response card row win over the card it replaces', () => {
    const merged = mergeGradedCard(before, { card: { id: 9 } as never })
    expect(merged.id).toBe(9)
  })
})

describe('tracked and estimated durations', () => {
  it('keeps English hour/minute precision, including zero', () => {
    expect(formatDurationMs(0, en.t)).toBe('0m')
    expect(formatDurationMs(45 * MIN, en.t)).toBe('45m')
    expect(formatDurationMs(90 * MIN, en.t)).toBe('1h 30m')
    expect(formatDurationMs(120 * MIN, en.t)).toBe('2h')
  })

  it('uses Arabic units and the chosen numerals for task durations', () => {
    const arab = createTranslator('ar', CATALOGS, { numerals: 'arab' }).t
    const latn = createTranslator('ar', CATALOGS, { numerals: 'latn' }).t
    expect(formatDurationMs(90 * MIN, arab)).toContain(courseArabic['l9.invites.hours.one'])
    expect(formatDurationMs(90 * MIN, arab)).toContain('٣٠')
    expect(formatDurationMs(90 * MIN, latn)).toContain('30')
    expect(formatDurationMs(90 * MIN, arab)).not.toMatch(/[mh]/)
    expect(formatDurationMs(3 * MIN, arab)).toContain(courseArabic['l9.acc.minutes'])
  })
})
