import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { intervalParts } from '@learning-hub/core'
import { formatIntervalParts } from '../src/lib/interval-label'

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
    expect(three).toContain('دقائق')
    expect(three).not.toContain('m')
  })

  it('takes the Arabic plural category for the count', () => {
    expect(label('ar', MIN)).toContain('دقيقة واحدة')
    expect(label('ar', 2 * MIN)).toContain('دقيقتان')
    // 3 is `few` and 11 is `many`: two different forms of the same noun.
    expect(label('ar', 3 * MIN)).toContain('دقائق')
    expect(label('ar', 11 * MIN)).not.toContain('دقائق')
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
