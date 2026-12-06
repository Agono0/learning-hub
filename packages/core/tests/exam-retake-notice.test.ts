/** A blocked retake is said in the reader's language, with the right plural form (#3831). */
import { describe, expect, it } from 'vitest'
import { retakeNoticeKey } from '../src/courses/exam-attempts'
import { createTranslator } from '../src/i18n/index'
import { en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'
import { registerCatalog, registerWholeEnglish } from '../src/i18n/catalogs/registry'

registerWholeEnglish(en)
registerCatalog('ar', ar)
const say = (locale: 'en' | 'ar', d: Parameters<typeof retakeNoticeKey>[0]) => {
  const k = retakeNoticeKey(d)!
  return createTranslator(locale).t(k.key, k.params)
}
const limit = (n: number) => ({
  allowed: false as const,
  reason: 'limit' as const,
  limit: n,
  message: '',
})
const wait = (min: number) => ({
  allowed: false as const,
  reason: 'cooldown' as const,
  waitMs: min * 60_000,
  message: '',
})

describe('retakeNoticeKey', () => {
  it('has nothing to say when the retake is allowed', () => {
    expect(retakeNoticeKey({ allowed: true, attemptsLeft: null })).toBeNull()
  })

  it('says the limit in English with one/other plurals', () => {
    expect(say('en', limit(1))).toBe('This exam allows 1 attempt and you have used it.')
    expect(say('en', limit(3))).toBe('This exam allows 3 attempts and you have used them.')
  })

  it('says the limit in Arabic, not English', () => {
    expect(say('ar', limit(2))).toBe('يسمح هذا الاختبار بمحاولتين وقد استنفدتهما.')
    expect(say('ar', limit(3))).toContain('محاولات')
    expect(say('ar', limit(3))).not.toMatch(/[A-Za-z]/)
  })

  it('switches from minutes to hours at an hour, rounding up', () => {
    expect(retakeNoticeKey(wait(30))!.key).toBe('l9.exam.retake.cooldownMinutes')
    expect(retakeNoticeKey(wait(61))).toEqual({
      key: 'l9.exam.retake.cooldownHours',
      params: { n: 2 },
    })
    expect(say('en', wait(1))).toContain('in 1 minute.')
    expect(say('ar', wait(120))).toContain('ساعتين')
    expect(say('ar', wait(120))).not.toMatch(/[A-Za-z]/)
  })
})
