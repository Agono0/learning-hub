import { describe, expect, it } from 'vitest'
import {
  arabicEquals,
  checkTypedAnswer,
  effectiveStrictness,
  findArabic,
  foldArabicWithMap,
  normalizeArabic,
  optionsForStrictness,
} from '../src/i18n/arabic-text'

// Each row: [a, b, equal under the ARB-001 defaults].
const PAIRS: [string, string, boolean][] = [
  ['أحمد', 'احمد', true],
  ['إسلام', 'اسلام', true],
  ['آمن', 'امن', true],
  ['ٱلكتاب', 'الكتاب', true],
  ['أ', 'إ', true],
  ['مصطفى', 'مصطفي', true],
  ['على', 'علي', true],
  ['مدرسة', 'مدرسه', false],
  ['مدرسة', 'مدرسة', true],
  ['كَتَبَ', 'كتب', true],
  ['مُحَمَّد', 'محمد', true],
  ['كِتَابٌ', 'كتاب', true],
  ['ٰهذا', 'هذا', true],
  ['كتـــاب', 'كتاب', true],
  ['مــــدرسة', 'مدرسة', true],
  ['١٢٣', '123', true],
  ['۱۲۳', '123', true],
  ['١٢٣', '۱۲۳', true],
  ['٠', '0', true],
  ['٩٨', '98', true],
  ['صفحة ٥', 'صفحة 5', true],
  ['  كتاب   جميل ', 'كتاب جميل', true],
  ['كتاب\tجميل', 'كتاب جميل', true],
  ['Book', 'book', true],
  ['كتاب', 'كتب', false],
  ['باب', 'ناب', false],
  ['ذهب', 'دهب', false],
  ['سأل', 'سال', true],
  ['سأل', 'سأل ', true],
  ['ؤ', 'و', false],
  ['ئ', 'ي', false],
  ['مؤمن', 'مومن', false],
  ['هدى', 'هدي', true],
  ['موسى', 'موسي', true],
  ['قرآن', 'قران', true],
  ['الْحَمْدُ لِلَّهِ', 'الحمد لله', true],
  ['بسم الله', 'بسم  الله', true],
  ['2024', '٢٠٢٤', true],
  ['abc ١', 'ABC 1', true],
  ['', '', true],
  ['ا', 'ب', false],
  ['مرحبا', 'مرحبًا', true],
]

describe('Arabic normalizer table (ARB-001)', () => {
  it('has at least 40 pairs', () => {
    expect(PAIRS.length).toBeGreaterThanOrEqual(40)
  })
  for (const [a, b, equal] of PAIRS) {
    it(`${JSON.stringify(a)} vs ${JSON.stringify(b)} is ${equal ? 'equal' : 'different'}`, () => {
      expect(arabicEquals(a, b)).toBe(equal)
    })
  }

  it('folds ta marbuta only when the option is on (rule 3)', () => {
    expect(arabicEquals('مدرسة', 'مدرسه')).toBe(false)
    expect(arabicEquals('مدرسة', 'مدرسه', { foldTaMarbuta: true })).toBe(true)
  })

  it('folds hamza carriers only when the option is on', () => {
    expect(arabicEquals('مؤمن', 'مومن', { foldHamzaCarriers: true })).toBe(true)
    expect(arabicEquals('شائع', 'شايع', { foldHamzaCarriers: true })).toBe(true)
  })

  it('each fold can be turned off', () => {
    expect(arabicEquals('أحمد', 'احمد', { foldAlef: false })).toBe(false)
    expect(arabicEquals('على', 'علي', { foldYa: false })).toBe(false)
    expect(arabicEquals('كَتَبَ', 'كتب', { stripMarks: false })).toBe(false)
    expect(arabicEquals('كتـاب', 'كتاب', { stripTatweel: false })).toBe(false)
    expect(arabicEquals('١٢', '12', { mapDigits: false })).toBe(false)
    expect(arabicEquals('Book', 'book', { lowercase: false })).toBe(false)
  })

  it('returns a key and leaves the stored string alone (rule 6)', () => {
    const stored = 'الْحَمْدُ لِلَّهِ ١٢'
    const copy = String(stored)
    expect(normalizeArabic(stored)).toBe('الحمد لله 12')
    expect(stored).toBe(copy)
  })
})

describe('highlight mapping after folding (ARB-002)', () => {
  const cases: [string, string, [number, number] | null][] = [
    ['الْحَمْدُ لِلَّهِ', 'الحمد', [0, 9]],
    ['الْحَمْدُ لِلَّهِ', 'لله', [10, 17]],
    ['كتـــاب جميل', 'كتاب', [0, 7]],
    ['كتـــاب جميل', 'جميل', [8, 12]],
    ['أحمد', 'احمد', [0, 4]],
    ['مُحَمَّد رسول', 'محمد', [0, 8]],
    ['مُحَمَّد رسول', 'رسول', [9, 13]],
    ['abc أحمد', 'احمد', [4, 8]],
    ['abc  def', 'abc def', [0, 8]],
    ['مدرسة', 'زززز', null],
  ]
  for (const [text, query, range] of cases) {
    it(`${JSON.stringify(query)} in ${JSON.stringify(text)}`, () => {
      const found = findArabic(text, query)
      expect(found && [found.start, found.end]).toEqual(range)
    })
  }

  it('records one original index per folded unit', () => {
    const folded = foldArabicWithMap('بَاب')
    expect(folded.text).toBe('باب')
    expect(folded.map).toEqual([0, 2, 3])
  })

  it('a highlight that ends on a letter includes that letter s marks', () => {
    const found = findArabic('كِتَابٌ', 'كتاب')!
    expect('كِتَابٌ'.slice(found.start, found.end)).toBe('كِتَابٌ')
  })

  it('does not end the highlight on a trailing tatweel', () => {
    const found = findArabic('كتابـ جميل', 'كتاب')!
    expect('كتابـ جميل'.slice(found.start, found.end)).toBe('كتاب')
  })

  it('an empty query finds nothing', () => {
    expect(findArabic('كتاب', '')).toBeNull()
    expect(findArabic('كتاب', '  ')).toBeNull()
  })
})

describe('typed answer strictness (ARB-003)', () => {
  const grade = (level: string, typed: string, key: string, extra = {}) =>
    checkTypedAnswer(typed, key, { strictness: level, ...extra })

  const strict: [string, string, boolean][] = [
    ['كتاب', 'كتاب', true],
    ['  كتاب ', 'كتاب', true],
    ['كتاب  جميل', 'كتاب جميل', true],
    ['كَتَبَ', 'كتب', false],
    ['أحمد', 'احمد', false],
    ['كتـاب', 'كتاب', false],
    ['١٢', '12', false],
    ['مدرسة', 'مدرسه', false],
    ['كتاب', 'كتب', false],
    ['', 'كتاب', false],
  ]
  for (const [typed, key, ok] of strict) {
    it(`strict: ${JSON.stringify(typed)} against ${JSON.stringify(key)} is ${ok}`, () => {
      expect(grade('strict', typed, key)).toBe(ok)
    })
  }

  const diacritics: [string, string, boolean][] = [
    ['كتب', 'كَتَبَ', true],
    ['كَتَبَ', 'كتب', true],
    ['كتاب', 'كِتَابٌ', true],
    ['كتـاب', 'كتاب', true],
    ['أحمد', 'احمد', false],
    ['إسلام', 'اسلام', false],
    ['مؤمن', 'مومن', false],
    ['هدى', 'هدي', false],
    ['١٢', '12', true],
    ['مدرسة', 'مدرسه', false],
  ]
  for (const [typed, key, ok] of diacritics) {
    it(`diacritics: ${JSON.stringify(typed)} against ${JSON.stringify(key)} is ${ok}`, () => {
      expect(grade('diacritics', typed, key)).toBe(ok)
    })
  }

  const hamza: [string, string, boolean][] = [
    ['احمد', 'أحمد', true],
    ['اسلام', 'إسلام', true],
    ['مومن', 'مؤمن', true],
    ['شايع', 'شائع', true],
    ['هدي', 'هدى', true],
    ['كتب', 'كَتَبَ', true],
    ['مدرسه', 'مدرسة', false],
    ['كتاب', 'كتب', false],
    ['قران', 'قرآن', true],
    ['١٢', '12', true],
  ]
  for (const [typed, key, ok] of hamza) {
    it(`diacritics-hamza: ${JSON.stringify(typed)} against ${JSON.stringify(key)} is ${ok}`, () => {
      expect(grade('diacritics-hamza', typed, key)).toBe(ok)
    })
  }

  it('ta marbuta against ha folds only when the deck opts in', () => {
    expect(grade('diacritics-hamza', 'مدرسه', 'مدرسة')).toBe(false)
    expect(grade('diacritics-hamza', 'مدرسه', 'مدرسة', { foldTaMarbuta: true })).toBe(true)
  })

  it('a vocalization deck grades a missing shadda as wrong', () => {
    expect(grade('diacritics-hamza', 'محمد', 'مُحَمَّد', { deckKind: 'vocalization' })).toBe(false)
    expect(grade('diacritics-hamza', 'مُحَمَّد', 'مُحَمَّد', { deckKind: 'vocalization' })).toBe(true)
    expect(grade('diacritics', 'محمد', 'مُحَمَّد', { deckKind: 'spelling' })).toBe(false)
  })

  it('a missing or unknown level is strict', () => {
    expect(effectiveStrictness(undefined)).toBe('strict')
    expect(effectiveStrictness('loose')).toBe('strict')
    expect(effectiveStrictness('diacritics')).toBe('diacritics')
    expect(checkTypedAnswer('كتب', 'كَتَبَ')).toBe(false)
  })

  it('the diacritics level keeps alef and ya distinct', () => {
    const o = optionsForStrictness('diacritics')
    expect(o.foldAlef).toBe(false)
    expect(o.foldYa).toBe(false)
  })
})
