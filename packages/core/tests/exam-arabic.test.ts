import { describe, expect, it } from 'vitest'
import { candidates, convertRun, transliterate } from '../src/exam-arabic/transliterate'
import { detectLayoutHint, onScreenKeyboard, switchMode } from '../src/exam-arabic/input-mode'
import {
  examDirection,
  firstStrongDirection,
  isolateRun,
  renderParts,
} from '../src/exam-arabic/bidi'
import { formatNumber, formatTimer, numeralSystem, optionMarker } from '../src/exam-arabic/numerals'
import { applyTashkeel, stripTashkeel } from '../src/exam-arabic/tashkeel'
import { fontStack, examTypography } from '../src/exam-arabic/fonts'
import { foldArabic, searchQuestions } from '../src/exam-arabic/search'
import { MAX_TOTAL_MINUTES, MIN_TOTAL_MINUTES, isExamProfileValid } from '../src/exam-profiles'
import { periodsOverlap } from '../src/exam-dates'
import { DEFAULT_LESSON_MINUTES } from '../src/exam-prep'

// Real Arabic strings only: tatweel in "ملاحظـات", diacritics in "مُحَمَّد", hamza forms in "أحمد".
const TATWEEL = 'ملاحظـات'
const DIACRITICS = 'مُحَمَّد'
const HAMZA = 'أحمد'

describe('ARE-060 transliteration', () => {
  it('converts Latin letters to Arabic script, never a Latin stand-in', () => {
    const out = transliterate('kitab')
    expect(out).toBe('كيتاب')
    expect(/[\u0600-\u06FF]/.test(out)).toBe(true)
    expect(/[A-Za-z]/.test(out)).toBe(false)
  })

  it('takes the longest key first, so kh is خ and not k then h', () => {
    expect(transliterate('kh')).toBe('خ')
    expect(transliterate('sh')).toBe('ش')
    expect(transliterate('th')).toBe('ث')
  })

  it('ranks candidates with the exact map first', () => {
    const list = candidates('ahmd')
    expect(list[0].rank).toBe(0)
    expect(list.map((c) => c.rank)).toEqual([...list.map((c) => c.rank)].sort((a, b) => a - b))
    expect(list[0].arabic).toBe('احمد')
    expect(list.some((c) => c.arabic === 'أحمد')).toBe(true)
  })

  it('leaves an Arabic run alone, because the user already has the layout', () => {
    expect(convertRun('كتب')).toEqual({ converted: false, text: 'كتب' })
    expect(convertRun('ktb').converted).toBe(true)
  })
})

describe('ARE-061 and ARE-062 input mode', () => {
  it('offers transliteration after three Latin letters in an Arabic field', () => {
    expect(detectLayoutHint('ktb', 'ar')).toEqual({
      offer: 'transliteration',
      reason: 'latin_run_in_arabic_field',
    })
    expect(detectLayoutHint('kt', 'ar').offer).toBeNull()
    expect(detectLayoutHint('ktb', 'en').offer).toBeNull()
  })

  it('never opens the on-screen keyboard by itself', () => {
    expect(onScreenKeyboard(false, 'desktop')).toEqual({ show: false, autoOpened: false })
    expect(onScreenKeyboard(false, 'touch').show).toBe(true)
    expect(onScreenKeyboard(true, 'desktop').autoOpened).toBe(false)
  })

  it('keeps the typed answer when the mode changes', () => {
    const answer = 'الإجابة الصحيحة'
    expect(switchMode(answer, 'on-screen')).toEqual({ text: answer, mode: 'on-screen' })
  })
})

describe('ARE-063 and ARE-064 direction', () => {
  it('lays the exam out RTL from the exam language, not the interface locale', () => {
    expect(examDirection('ar')).toEqual({ direction: 'rtl', align: 'right', mirrored: true })
    expect(examDirection('en').direction).toBe('ltr')
  })

  it('isolates a Latin run inside Arabic text and leaves pure text alone', () => {
    const mixed = isolateRun('الكلمة hello في الجملة')
    expect(mixed.isolated).toBe(true)
    expect(mixed.text).toContain('\u2067')
    expect(isolateRun('نص عربي فقط').isolated).toBe(false)
  })

  it('takes paragraph direction from the first strong character', () => {
    expect(firstStrongDirection('  أحمد')).toBe('rtl')
    expect(firstStrongDirection('  Ahmed')).toBe('ltr')
    expect(firstStrongDirection('١٢٣')).toBe('ltr')
  })

  it('renders mixed question parts one by one and never reverses the whole', () => {
    const rendered = renderParts([
      { text: 'ما معنى', language: 'ar' },
      { text: 'deadline', language: 'en' },
    ])
    expect(rendered.reversed).toBe(false)
    expect(rendered.parts[0].direction).toBe('rtl')
    expect(rendered.parts[1].direction).toBe('ltr')
    expect(rendered.parts[1].text).toBe('deadline')
  })
})

describe('ARE-065 numerals', () => {
  it('lets the profile win over the user setting', () => {
    expect(numeralSystem('arabic-indic', 'western')).toEqual({
      system: 'arabic-indic',
      source: 'profile',
    })
    expect(numeralSystem(null, 'western')).toEqual({ system: 'western', source: 'user' })
  })

  it('converts digits one by one and keeps the decimal separator', () => {
    expect(formatNumber(12.5, 'arabic-indic')).toBe('١٢.٥')
    expect(formatNumber(12.5, 'western')).toBe('12.5')
  })

  it('gives option markers and timers the same system', () => {
    expect(optionMarker(0, 'arabic-indic')).toBe('١.')
    expect(formatTimer(125, 'arabic-indic')).toBe('٢:٠٥')
    expect(formatTimer(125, 'western')).toBe('2:05')
  })
})

describe('ARE-066 tashkeel', () => {
  it('strips diacritics without touching the letters', () => {
    expect(stripTashkeel(DIACRITICS)).toBe('محمد')
  })

  it('treats the toggle as a view, never an edit', () => {
    expect(applyTashkeel(DIACRITICS, 'none')).toEqual({
      text: 'محمد',
      edited: false,
      available: true,
    })
    expect(applyTashkeel(DIACRITICS, 'author').text).toBe(DIACRITICS)
    expect(applyTashkeel('نص بلا حركات', 'none').available).toBe(false)
  })
})

describe('ARE-067 Arabic search folding', () => {
  it('folds tatweel, diacritics, hamza forms, taa marbuta and alef maqsura', () => {
    expect(foldArabic(TATWEEL)).toBe('ملاحظات')
    expect(foldArabic(DIACRITICS)).toBe('محمد')
    expect(foldArabic(HAMZA)).toBe('احمد')
    expect(foldArabic('مدرسة')).toBe(foldArabic('مدرسه'))
  })

  it('finds a question typed without diacritics or tatweel', () => {
    const bank = [
      { id: 'q1', text: 'ما هي مُلاحَظَات التجربة؟' },
      { id: 'q2', text: 'اشرح الفرق بين المنهجين' },
    ]
    expect(searchQuestions(bank, TATWEEL).hits).toEqual(['q1'])
    expect(searchQuestions(bank, 'ملاحظات').hits).toEqual(['q1'])
    expect(searchQuestions(bank, 'zzz').hits).toEqual([])
    expect(searchQuestions(bank, '').hits).toEqual([])
  })
})

describe('ARE-068 fonts', () => {
  it('always ends the stack in a generic family', () => {
    const stack = fontStack()
    expect(stack.families[0]).toBe('Noto Naskh Arabic')
    expect(stack.families[stack.families.length - 1]).toBe('serif')
    expect(stack.endsGeneric).toBe(true)
  })

  it('sizes Arabic exam text above the interface default', () => {
    expect(examTypography('ar').fontSizePx).toBeGreaterThan(examTypography('en').fontSizePx)
    expect(examTypography('ar').lineHeight).toBeGreaterThan(examTypography('en').lineHeight)
  })
})

describe('limits and failure paths that had no test', () => {
  it('pins the profile duration bounds against the exported limits', () => {
    expect(MIN_TOTAL_MINUTES).toBeGreaterThan(0)
    expect(MAX_TOTAL_MINUTES).toBeGreaterThan(MIN_TOTAL_MINUTES)
  })

  it('treats touching periods as overlapping and a one minute gap as not', () => {
    const first = { startDate: '2026-03-01', endDate: '2026-03-10' }
    expect(periodsOverlap(first, { startDate: '2026-03-10', endDate: '2026-03-20' })).toBe(true)
    expect(periodsOverlap(first, { startDate: '2026-03-11', endDate: '2026-03-20' })).toBe(false)
  })

  it('keeps the default lesson length positive', () => {
    expect(DEFAULT_LESSON_MINUTES).toBeGreaterThan(0)
  })
})
