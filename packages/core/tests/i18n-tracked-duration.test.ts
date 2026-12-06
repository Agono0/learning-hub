import { describe, expect, it } from 'vitest'
import { formatTrackedDuration } from '../src/i18n'

const min = (n: number) => n * 60_000

describe('formatTrackedDuration', () => {
  it('reads Arabic with the right plural form at 0, 1, 2, 11 and 100 minutes', () => {
    const at = (n: number) => formatTrackedDuration(min(n), 'ar', 'latn')
    expect(at(0)).toBe('0 دقيقة')
    expect(at(1)).toBe('دقيقة')
    expect(at(2)).toBe('دقيقتان')
    expect(at(3)).toBe('3 دقائق')
    expect(at(11)).toBe('11 دقيقة')
  })

  it('reads 100 minutes as hours and minutes', () => {
    expect(formatTrackedDuration(min(100), 'ar', 'latn')).toBe('ساعة و40 دقيقة')
    expect(formatTrackedDuration(min(100), 'en')).toBe('1 hour, 40 minutes')
  })

  it('joins hours and minutes, and drops a zero minute part', () => {
    expect(formatTrackedDuration(min(90), 'ar', 'latn')).toBe('ساعة و30 دقيقة')
    expect(formatTrackedDuration(min(120), 'ar', 'latn')).toBe('ساعتان')
    expect(formatTrackedDuration(min(150), 'en')).toBe('2 hours, 30 minutes')
  })

  it('follows the numeral preference', () => {
    expect(formatTrackedDuration(min(11), 'ar', 'arab')).toBe('١١ دقيقة')
  })

  it('treats a missing or negative duration as zero minutes', () => {
    expect(formatTrackedDuration(Number.NaN, 'en')).toBe('0 minutes')
    expect(formatTrackedDuration(-5, 'en')).toBe('0 minutes')
  })

  it('has a narrow form for badges that matches the old English "1h 30m"', () => {
    expect(formatTrackedDuration(min(90), 'en', undefined, 'narrow')).toBe('1h 30m')
    expect(formatTrackedDuration(min(45), 'en', undefined, 'narrow')).toBe('45m')
    expect(formatTrackedDuration(min(120), 'en', undefined, 'narrow')).toBe('2h')
    expect(formatTrackedDuration(min(90), 'ar', 'latn', 'narrow')).toBe('1 س و30 د')
  })
})
