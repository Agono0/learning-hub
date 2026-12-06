/** The New course lane (spec 51): both locales carry the same keys and each count reads in its own plural form. */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { en } from '../src/i18n/catalogs/lanes/l51-course-new'
import { ar } from '../src/i18n/catalogs/lanes/l51-course-new.ar'

const tEn = createTranslator('en', { en, ar }).t
const tAr = createTranslator('ar', { en, ar }).t

const slots = (s: string) => [...new Set([...s.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1]))].sort()

describe('l51-course-new lane', () => {
  it('has the same keys in English and Arabic', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })

  it('names the same placeholders in both locales', () => {
    for (const key of Object.keys(en)) expect(slots(ar[key]), key).toEqual(slots(en[key]))
  })

  it('uses its own prefix only', () => {
    for (const key of Object.keys(en)) expect(key.startsWith('l51.courseNew.'), key).toBe(true)
  })

  it('reads English counts in the right form', () => {
    expect(tEn('l51.courseNew.outline.lessons', { count: 1 })).toBe('1 lesson')
    expect(tEn('l51.courseNew.outline.lessons', { count: 3 })).toBe('3 lessons')
    expect(tEn('l51.courseNew.errors.title', { count: 1, kind: 'JSON' })).toBe(
      'This JSON must be fixed in 1 place',
    )
    expect(tEn('l51.courseNew.stat.minutes', { count: 20 })).toBe('20 minutes')
    expect(tEn('l51.courseNew.stat.hours', { count: 1 })).toBe('1 hour')
  })

  it('reads Arabic counts in all of one, two, few, many', () => {
    const lessons = (n: number) => tAr('l51.courseNew.outline.lessons', { count: n })
    expect(lessons(1)).toBe('درس واحد')
    expect(lessons(2)).toBe('درسان')
    expect(lessons(3)).toContain('دروس')
    expect(lessons(11)).toContain('درسًا')
    expect(lessons(100)).toContain('درس')
    expect(lessons(3)).not.toBe(lessons(11))
    expect(tAr('l51.courseNew.stat.minutes', { count: 2 })).toBe('دقيقتان')
  })
})
