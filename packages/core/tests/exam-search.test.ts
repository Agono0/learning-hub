import { describe, expect, it } from 'vitest'
import { foldArabicQuery, searchArabicQuestions } from '../src/exam-rules/search'

// Real Arabic strings only: tatweel in "ملاحظـات", diacritics in "مُحَمَّد", hamza forms in "أحمد".
const TATWEEL = 'ملاحظـات'
const DIACRITICS = 'مُحَمَّد'
const HAMZA = 'أحمد'

describe('searching the Arabic question bank (ARE-067)', () => {
  it('folds tatweel, diacritics, hamza forms, taa marbuta and alef maqsura', () => {
    expect(foldArabicQuery(TATWEEL)).toBe('ملاحظات')
    expect(foldArabicQuery(DIACRITICS)).toBe('محمد')
    expect(foldArabicQuery(HAMZA)).toBe('احمد')
    expect(foldArabicQuery('مدرسة')).toBe(foldArabicQuery('مدرسه'))
    expect(foldArabicQuery('مصطفى')).toBe(foldArabicQuery('مصطفي'))
  })

  it('finds a question typed without diacritics or tatweel', () => {
    const bank = [
      { id: 'q1', text: 'ما هي مُلاحَظَات التجربة؟' },
      { id: 'q2', text: 'اشرح الفرق بين المنهجين' },
    ]
    expect(searchArabicQuestions(bank, TATWEEL)).toEqual({
      hits: ['q1'],
      foldedQuery: 'ملاحظات',
    })
    expect(searchArabicQuestions(bank, 'ملاحظات').hits).toEqual(['q1'])
    expect(searchArabicQuestions(bank, 'zzz').hits).toEqual([])
    expect(searchArabicQuestions(bank, '').hits).toEqual([])
    expect(searchArabicQuestions(bank, '   ').hits).toEqual([])
  })
})
