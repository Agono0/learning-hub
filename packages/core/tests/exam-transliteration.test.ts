import { describe, expect, it } from 'vitest'
import {
  commitTransliteratedText,
  isLatinTyping,
  shouldOfferTransliteration,
  transliterate,
  transliterationKey,
} from '../src/i18n/transliterate'

/** ARE-060 acceptance: the intended word is in the top three candidates. */
const FIXTURE: [string, string][] = [
  ['kitab', 'كتاب'],
  ['qalam', 'قلم'],
  ['madrasa', 'مدرسة'],
  ['talib', 'طالب'],
  ['salam', 'سلام'],
  ['shukran', 'شكرا'],
  ['marhaba', 'مرحبا'],
  ['yawm', 'يوم'],
  ['shahr', 'شهر'],
  ['sana', 'سنة'],
  ['waqt', 'وقت'],
  ['dars', 'درس'],
  ['imtihan', 'امتحان'],
  ['sual', 'سؤال'],
  ['jawab', 'جواب'],
  ['sahih', 'صحيح'],
  ['khata', 'خطأ'],
  ['fikra', 'فكرة'],
  ['raqm', 'رقم'],
  ['adad', 'عدد'],
  ['jame', 'جمع'],
  ['tarh', 'طرح'],
  ['darb', 'ضرب'],
  ['qisma', 'قسمة'],
  ['mithal', 'مثال'],
  ['natija', 'نتيجة'],
  ['jadwal', 'جدول'],
  ['mustawa', 'مستوى'],
  ['mawdu', 'موضوع'],
  ['kalima', 'كلمة'],
]

describe('transliteration candidates (ARE-060)', () => {
  it('puts the intended word in the top three for all thirty fixture words', () => {
    const misses: string[] = []
    for (const [latin, arabic] of FIXTURE) {
      const candidates = transliterate(latin)
      if (!candidates.slice(0, 3).includes(arabic)) {
        misses.push(`${latin} -> ${candidates.slice(0, 3).join(', ')} (wanted ${arabic})`)
      }
    }
    expect(misses).toEqual([])
  })

  it('returns Arabic, never the Latin form, for a word it has not seen', () => {
    const candidates = transliterate('zubda')
    expect(candidates.length).toBeGreaterThan(0)
    expect(candidates[0]).toMatch(/[\u0600-\u06ff]/)
    expect(candidates[0]).not.toMatch(/[A-Za-z]/)
  })

  it('offers flexible spellings as separate candidates without duplicates', () => {
    const candidates = transliterate('safar', { limit: 10 })
    expect(new Set(candidates).size).toBe(candidates.length)
    expect(candidates.length).toBeGreaterThan(1)
  })

  it('raises a word this device has chosen before', () => {
    const plain = transliterate('safar', { limit: 5 })
    const learned = transliterate('safar', { limit: 5, frequencies: { سفر: 9 } })
    expect(learned[0]).toBe('سفر')
    expect(learned[0]).not.toBe(plain[0])
  })

  it('clamps the limit and returns nothing for empty input', () => {
    expect(transliterate('')).toEqual([])
    expect(transliterate('   ')).toEqual([])
    expect(transliterate('kitab', { limit: 1 }).length).toBe(1)
    expect(transliterate('kitab', { limit: 500 }).length).toBeLessThanOrEqual(20)
  })

  it('keys on letters only, so apostrophes and case do not matter', () => {
    expect(transliterationKey("Kit'ab")).toBe('kitab')
    expect(transliterate("Kit'ab")[0]).toBe(transliterate('kitab')[0])
  })
})

describe('committing the answer (ARE-060 rules 4 and 5)', () => {
  it('commits the accepted Arabic, not the Latin form', () => {
    expect(commitTransliteratedText({ mode: 'on', latin: 'kitab', accepted: 'كتاب' })).toBe('كتاب')
  })

  it('commits Latin as typed when the learner asks for it', () => {
    expect(
      commitTransliteratedText({
        mode: 'on',
        latin: 'Shakespeare',
        accepted: 'شكسبير',
        keepLatin: true,
      }),
    ).toBe('Shakespeare')
  })

  it('leaves the field alone when the mode is off', () => {
    expect(commitTransliteratedText({ mode: 'off', latin: 'kitab', accepted: 'كتاب' })).toBe(
      'kitab',
    )
  })

  it('falls back to what was typed when no candidate was accepted', () => {
    expect(commitTransliteratedText({ mode: 'on', latin: 'kitab' })).toBe('kitab')
  })
})

describe('the layout hint (ARE-061)', () => {
  const arabicField = { expectedLanguage: 'ar', typed: 'kitab' }

  it('offers the mode when Latin is typed into an Arabic field', () => {
    expect(shouldOfferTransliteration(arabicField)).toBe(true)
  })

  it('stays quiet once dismissed for the deck', () => {
    expect(shouldOfferTransliteration({ ...arabicField, dismissedForDeck: true })).toBe(false)
  })

  it('stays quiet on a device that already has an Arabic keyboard', () => {
    expect(shouldOfferTransliteration({ ...arabicField, arabicSystemKeyboard: true })).toBe(false)
  })

  it('never fires for a non-Arabic field, for Arabic typing, or while the mode is on', () => {
    expect(shouldOfferTransliteration({ expectedLanguage: 'en', typed: 'kitab' })).toBe(false)
    expect(shouldOfferTransliteration({ expectedLanguage: 'ar', typed: 'كتاب' })).toBe(false)
    expect(shouldOfferTransliteration({ ...arabicField, mode: 'on' })).toBe(false)
    expect(shouldOfferTransliteration({ expectedLanguage: 'ar-EG', typed: '' })).toBe(false)
  })

  it('recognises Latin typing only', () => {
    expect(isLatinTyping('kitab')).toBe(true)
    expect(isLatinTyping("wa'l")).toBe(true)
    expect(isLatinTyping('كتاب')).toBe(false)
    expect(isLatinTyping('12')).toBe(false)
  })
})
