/** The language a course declares and how it reads (LMS-184 to LMS-186). */
import { describe, expect, it } from 'vitest'
import {
  COURSE_LANGUAGE_TAGS,
  MACHINE_TRANSLATION,
  courseLanguageLine,
  filterByLanguage,
  filterKeepsOrder,
  isCourseLanguageTag,
  languageChangeNotice,
  languageState,
  normalizeCourseLanguage,
  publishLanguageProblem,
  trackLanguageLine,
  trackLanguageState,
} from '../src/courses/language'

describe('a language is a tag, not free text', () => {
  it('canonicalises a stored value', () => {
    expect(normalizeCourseLanguage(' AR ')).toBe('ar')
    expect(normalizeCourseLanguage('en-GB')).toBe('en-gb')
    expect(normalizeCourseLanguage('English')).toBeNull()
    expect(normalizeCourseLanguage('')).toBeNull()
    expect(normalizeCourseLanguage(null)).toBeNull()
  })

  it('offers the tags the product writes without gating other languages', () => {
    expect(COURSE_LANGUAGE_TAGS).toContain('ar')
    expect(isCourseLanguageTag('sw')).toBe(true)
    expect(isCourseLanguageTag('not a tag')).toBe(false)
  })
})

describe('a course with no language', () => {
  it('reads as not stated rather than English', () => {
    expect(languageState(null)).toEqual({ stated: false, tag: null, key: 'l9.lang.notStated' })
    expect(languageState('ar')).toEqual({ stated: true, tag: 'ar', key: 'l9.lang.ar' })
  })

  it('is refused at publish with the field named', () => {
    expect(publishLanguageProblem(null)).toEqual({ field: 'language', code: 'language_required' })
    expect(publishLanguageProblem('ar')).toBeNull()
  })
})

describe('the line a learner reads', () => {
  it('states the mismatch only when the course language differs from the app', () => {
    expect(courseLanguageLine('ar', 'en')).toMatchObject({ shown: true, key: 'l9.lang.otherLine' })
    expect(courseLanguageLine('ar', 'ar').shown).toBe(false)
    expect(courseLanguageLine(null, 'ar')).toMatchObject({ shown: true, key: 'l9.lang.notStated' })
  })

  it('names the language and never uses a flag', () => {
    const line = courseLanguageLine('zh', 'en')
    expect(line.tag).toBe('zh')
    expect(JSON.stringify(line)).not.toMatch(/🇺|🇨|🏳/u)
  })
})

describe('a track whose courses differ', () => {
  it('states the mixture instead of borrowing one language', () => {
    expect(trackLanguageState(['ar', 'en'])).toBe('mixed')
    expect(trackLanguageLine(['ar', 'en'])).toBe('l9.lang.trackMixed')
    expect(trackLanguageState(['ar', 'ar'])).toBe('one')
    expect(trackLanguageState([null, ''])).toBe('none')
    expect(trackLanguageLine([null])).toBe('l9.lang.trackNone')
  })
})

describe('changing the language of a course people are in', () => {
  it('carries the usual change notice', () => {
    expect(languageChangeNotice(true, 'en', 'ar')).toBe('l9.lang.changeNotice')
    expect(languageChangeNotice(true, 'en', 'en')).toBeNull()
    expect(languageChangeNotice(false, 'en', 'ar')).toBeNull()
  })
})

describe('the app does not translate lesson text', () => {
  it('states the stance and does not block browser translation', () => {
    expect(MACHINE_TRANSLATION.applied).toBe(false)
    expect(MACHINE_TRANSLATION.browserTranslationBlocked).toBe(false)
    expect(MACHINE_TRANSLATION.statementKey).toBe('l9.lang.noTranslate')
  })
})

describe('the catalogue filter', () => {
  const courses = [
    { id: 1, language: 'ar' },
    { id: 2, language: 'en' },
    { id: 3, language: null },
    { id: 4, language: 'ar' },
  ]

  it('shows one language and states how many it hid', () => {
    const { shown, excluded } = filterByLanguage(courses, 'ar')
    expect(shown.map((c) => c.id)).toEqual([1, 4])
    expect(excluded).toBe(2)
    expect(filterByLanguage(courses, null)).toMatchObject({ excluded: 0 })
  })

  it('never reorders what it keeps', () => {
    expect(filterKeepsOrder(courses, 'ar')).toBe(true)
    expect(filterKeepsOrder(courses, 'en')).toBe(true)
  })
})
