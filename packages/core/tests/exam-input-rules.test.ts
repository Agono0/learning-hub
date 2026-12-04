import { describe, expect, it } from 'vitest'
import {
  FrequencyTable,
  candidatesFor,
  commit,
  gradedPayloadIsArabic,
  transliteratePhrase,
} from '../src/exam-rules/transliterate'
import {
  dismissHint,
  onScreenKeyboard,
  parseDismissals,
  serializeDismissals,
  shouldOfferTransliteration,
  switchInputMode,
} from '../src/exam-rules/input-hints'
import {
  digitBidiClass,
  formatExamNumber,
  isolateNumbers,
  parseExamNumber,
  resolveNumeralSystem,
  toArabicIndic,
  toWestern,
} from '../src/exam-rules/numerals'

const FIXTURES: [string, string][] = [
  ['kitab', 'كتاب'],
  ['kitaba', 'كتابة'],
  ['madrasa', 'مدرسة'],
  ['madrasah', 'مدرسة'],
  ['salam', 'سلام'],
  ['shukran', 'شكرا'],
  ['bayt', 'بيت'],
  ['qalam', 'قلم'],
  ['talib', 'طالب'],
  ['mu3allim', 'معلم'],
  ['marhaba', 'مرحبا'],
  ['sabah', 'صباح'],
  ['layl', 'ليل'],
  ['nahar', 'نهار'],
  ['yawm', 'يوم'],
  ['shams', 'شمس'],
  ['qamar', 'قمر'],
  ['kabir', 'كبير'],
  ['saghir', 'صغير'],
  ['jamil', 'جميل'],
  ['3arabi', 'عربي'],
  ['imtihan', 'امتحان'],
  ['jawab', 'جواب'],
  ['dars', 'درس'],
  ['madina', 'مدينة'],
  ['walid', 'والد'],
  ['walad', 'ولد'],
  ['bint', 'بنت'],
  ['3ilm', 'علم'],
  ['lugha', 'لغة'],
  ['ahmad', 'أحمد'],
  ['masr', 'مصر'],
  ['7isab', 'حساب'],
  ['5ubz', 'خبز'],
]

describe('transliteration engine (ARE-060)', () => {
  it('puts the intended word in the top 3 for a 35-word fixture set', () => {
    const misses = FIXTURES.filter(([latin, arabic]) => {
      return !candidatesFor(latin, new FrequencyTable(), 3).some((c) => c.text === arabic)
    })
    expect(misses).toEqual([])
  })

  it('ranks learned choices ahead of the lexicon', () => {
    const table = new FrequencyTable()
    const before = candidatesFor('bint', table, 5)
    const alt = before.find((c) => c.text !== 'بنت')!
    commit({ chosen: alt.text, typed: 'bint' }, table)
    expect(candidatesFor('bint', table, 5)[0]).toEqual({ text: alt.text, source: 'learned' })
  })

  it('serializes the frequency table and ignores junk when restored', () => {
    const t = new FrequencyTable()
    t.record('كتاب')
    t.record('كتاب')
    const copy = new FrequencyTable({ ...t.toJSON(), bad: -3, worse: Number.NaN })
    expect(copy.count('كتاب')).toBe(2)
    expect(copy.count('bad')).toBe(0)
  })

  it('returns nothing for empty, overlong or unmapped input', () => {
    expect(candidatesFor('   ')).toEqual([])
    expect(candidatesFor('a'.repeat(40))).toEqual([])
    expect(candidatesFor('kit#ab')).toEqual([])
  })

  it('transliterates a phrase and keeps whitespace', () => {
    expect(transliteratePhrase('kitab  qalam')).toBe('كتاب  قلم')
  })

  it('keeps Latin only through the escape hatch, never in a graded payload', () => {
    const esc = commit({ chosen: null, typed: 'Paris' })
    expect(esc).toEqual({ text: 'Paris', escaped: true })
    expect(gradedPayloadIsArabic(esc.text, esc.escaped)).toBe(true)
    expect(gradedPayloadIsArabic('kitab', false)).toBe(false)
    expect(gradedPayloadIsArabic('كتاب', false)).toBe(true)
  })

  it('does not record a learned choice when the learner escapes', () => {
    const table = new FrequencyTable()
    commit({ chosen: null, typed: 'Paris' }, table)
    expect(table.toJSON()).toEqual({})
  })
})

describe('transliteration offer (ARE-061)', () => {
  const base = {
    expectedLanguage: 'ar',
    typed: 'kitab',
    transliterationOn: false,
    systemKeyboardIsArabic: false,
    deckId: 'deck-1',
    dismissedDecks: new Set<string>(),
  }

  it('offers when Latin is typed into an Arabic field', () => {
    expect(shouldOfferTransliteration(base)).toBe(true)
    expect(shouldOfferTransliteration({ ...base, expectedLanguage: 'ar-EG' })).toBe(true)
  })

  it('stays quiet in every other case', () => {
    expect(shouldOfferTransliteration({ ...base, expectedLanguage: 'en' })).toBe(false)
    expect(shouldOfferTransliteration({ ...base, transliterationOn: true })).toBe(false)
    expect(shouldOfferTransliteration({ ...base, systemKeyboardIsArabic: true })).toBe(false)
    expect(shouldOfferTransliteration({ ...base, typed: 'كتاب' })).toBe(false)
    expect(shouldOfferTransliteration({ ...base, typed: '123' })).toBe(false)
    expect(shouldOfferTransliteration({ ...base, typed: '' })).toBe(false)
  })

  it('remembers a dismissal per deck only', () => {
    const d = dismissHint(new Set(), 'deck-1')
    expect(shouldOfferTransliteration({ ...base, dismissedDecks: d })).toBe(false)
    expect(shouldOfferTransliteration({ ...base, dismissedDecks: d, deckId: 'deck-2' })).toBe(true)
  })

  it('round-trips dismissals and rejects bad stored data', () => {
    const d = dismissHint(dismissHint(new Set(), 'b'), 'a')
    expect(serializeDismissals(d)).toEqual(['a', 'b'])
    expect([...parseDismissals(['a', 7, '', null, 'b'])]).toEqual(['a', 'b'])
    expect(parseDismissals('nope').size).toBe(0)
  })
})

describe('exam numerals (ARE-065)', () => {
  it('lets the profile override the user setting', () => {
    expect(resolveNumeralSystem('western', 'arabic-indic')).toBe('western')
    expect(resolveNumeralSystem(null, 'arabic-indic')).toBe('arabic-indic')
    expect(resolveNumeralSystem(undefined, 'western')).toBe('western')
  })

  it('converts digit families both ways', () => {
    expect(toArabicIndic('Q12 of 40')).toBe('Q١٢ of ٤٠')
    expect(toWestern('٣٫٥ ۴')).toBe('3٫5 4')
  })

  it('formats with CLDR separators', () => {
    expect(
      formatExamNumber(1234567.5, { system: 'arabic-indic', decimals: 1, grouping: true }),
    ).toBe('١٬٢٣٤٬٥٦٧٫٥')
    expect(formatExamNumber(1234567.5, { system: 'western', decimals: 1, grouping: true })).toBe(
      '1,234,567.5',
    )
    expect(formatExamNumber(-7, { system: 'arabic-indic' })).toBe('-٧')
    expect(formatExamNumber(Number.NaN, { system: 'western' })).toBe('')
  })

  it('does not print a minus sign for a rounded zero', () => {
    expect(formatExamNumber(-0.001, { system: 'western', decimals: 1 })).toBe('0.0')
  })

  it('parses either family back to the same stored value', () => {
    expect(parseExamNumber('٣٫٥')).toBe(3.5)
    expect(parseExamNumber('3.5')).toBe(3.5)
    expect(parseExamNumber('١٬٢٣٤')).toBe(1234)
    expect(parseExamNumber('1,234')).toBe(1234)
    expect(parseExamNumber('-٢')).toBe(-2)
    expect(parseExamNumber('abc')).toBeNull()
    expect(parseExamNumber('')).toBeNull()
  })

  it('reports the bidi class of each digit family', () => {
    expect(digitBidiClass('3')).toBe('EN')
    expect(digitBidiClass('٣')).toBe('AN')
    expect(digitBidiClass('٫')).toBe('AN')
    expect(digitBidiClass('a')).toBeNull()
  })

  it('isolates number runs for RTL sentences in both families', () => {
    expect(isolateNumbers('الدرجة 87.5 من 100')).toBe('الدرجة \u206687.5\u2069 من \u2066100\u2069')
    expect(isolateNumbers('الدرجة ٨٧٫٥')).toBe('الدرجة \u2066٨٧٫٥\u2069')
  })
})

describe('the on-screen Arabic keyboard (ARE-062)', () => {
  it('is offered, never opened by itself', () => {
    expect(onScreenKeyboard(false, 'desktop')).toEqual({ show: false, autoOpened: false })
    expect(onScreenKeyboard(false, 'touch')).toEqual({ show: true, autoOpened: false })
    expect(onScreenKeyboard(true, 'desktop')).toEqual({ show: true, autoOpened: false })
  })

  it('keeps the typed answer when the mode changes', () => {
    const answer = 'الإجابة الصحيحة'
    expect(switchInputMode(answer, 'on-screen')).toEqual({ text: answer, mode: 'on-screen' })
    expect(switchInputMode(answer, 'arabic-keyboard').text).toBe(answer)
  })
})
