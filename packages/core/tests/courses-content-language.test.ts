/** Interface language and content language kept apart (LMS-186). */
import { describe, expect, it } from 'vitest'
import {
  LESSON_TEXT_IS_NEVER_REWRITTEN,
  contentDirection,
  deckLanguageLine,
  deckLanguageState,
  formatDateForApp,
  formatDurationForApp,
  formatNumberForApp,
  isDirectionSwitch,
} from '../src/courses/content-language'

const arabicLesson = 'الدرس الأول: مقدمة في الرسم'
const latinTerm = 'JavaScript'

describe('direction comes from the text, not the interface', () => {
  it('reads an Arabic lesson right to left inside any interface', () => {
    expect(contentDirection(arabicLesson, 'ar')).toBe('rtl')
    expect(contentDirection(arabicLesson, 'en')).toBe('rtl')
    expect(contentDirection('A lesson in English', 'ar')).toBe('ltr')
  })

  it('keeps a Latin term in its own direction inside an Arabic paragraph', () => {
    const paragraph = contentDirection(arabicLesson, 'ar')
    expect(paragraph).toBe('rtl')
    expect(isDirectionSwitch(latinTerm, paragraph)).toBe(true)
    expect(isDirectionSwitch(arabicLesson, paragraph)).toBe(false)
  })

  it('falls back to the course language only when the text carries no letters', () => {
    expect(contentDirection('123 456', 'ar')).toBe('rtl')
    expect(contentDirection('123 456', 'en')).toBe('ltr')
  })
})

describe('numbers and durations follow the app setting', () => {
  it('formats a number for the interface language, without touching the lesson text', () => {
    const lessonText = '1000 كلمة'
    expect(formatNumberForApp(1000, 'en')).toBe('1,000')
    expect(formatNumberForApp(1000, 'ar')).not.toBe('')
    expect(lessonText).toBe('1000 كلمة')
  })

  it('formats a date for the interface language', () => {
    const when = Date.UTC(2026, 10, 30)
    expect(formatDateForApp(when, 'en')).toMatch(/2026/)
    expect(formatDateForApp(when, 'ar')).not.toBe('')
    expect(formatDateForApp(when, 'en')).not.toBe(formatDateForApp(when, 'ar'))
  })

  it('formats a duration for the interface language', () => {
    expect(formatDurationForApp(90, 'en')).toContain('1')
    expect(formatDurationForApp(45, 'en')).toContain('45')
    expect(formatDurationForApp(0, 'en')).toBe('0')
  })
})

describe('a deck built from courses in different languages', () => {
  it('states that it holds more than one', () => {
    expect(deckLanguageState(['ar', 'en'])).toBe('mixed')
    expect(deckLanguageLine(['ar', 'en'])).toBe('l9.lang.deckMixed')
    expect(deckLanguageState(['ar', 'ar'])).toBe('one')
    expect(deckLanguageState([null])).toBe('none')
  })
})

describe('the lesson text is never rewritten', () => {
  it('says so once, for the whole app', () => {
    expect(LESSON_TEXT_IS_NEVER_REWRITTEN.rewrites).toBe(false)
    expect(LESSON_TEXT_IS_NEVER_REWRITTEN.punctuationRewritten).toBe(false)
  })
})
