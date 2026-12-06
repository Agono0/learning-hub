/** The "Ready" line after an export says each count in the right plural form, in both languages, at 1 as well as 0, 2 and 11. */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import '../src/components/LearnerExportPanel'

const ready = (locale: 'en' | 'ar', n: number, m = n, c = n) =>
  createTranslator(locale)
    .t('l9.exp.ready', { courses: n, submissions: m, certificates: c })
    .replace(/[\u2066-\u2069]/g, '')

describe('l9.exp.ready plurals', () => {
  it('English: one is singular, other counts are plural', () => {
    expect(ready('en', 1)).toContain('1 course,')
    expect(ready('en', 1)).toContain('1 submission,')
    expect(ready('en', 1)).toContain('1 certificate.')
    expect(ready('en', 1)).not.toMatch(/1 (courses|submissions|certificates)/)
    expect(ready('en', 0)).toContain('0 courses')
    expect(ready('en', 2, 3, 11)).toContain('2 courses, 3 submissions, 11 certificates.')
  })
  it('Arabic: the noun agrees with the number, never the bare plural after 1', () => {
    const one = ready('ar', 1)
    expect(one).toContain('مقرر واحد')
    expect(one).toContain('تسليم واحد')
    expect(one).toContain('شهادة واحدة')
    expect(one).not.toMatch(/\b1 /)
    expect(ready('ar', 2)).toContain('مقرران')
    expect(ready('ar', 3)).toContain('3 مقررات')
    expect(ready('ar', 11)).toContain('11 مقررًا')
    expect(ready('ar', 0)).toContain('لا مقررات')
  })
})
