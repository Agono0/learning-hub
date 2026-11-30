/**
 * Natural-language dates and repeats in English and Arabic (PLN-102). The anchor day is Monday
 * 2026-11-30 so every expected day below can be checked against a calendar.
 */
import { describe, expect, it } from 'vitest'
import {
  findNaturalPhrases,
  foldText,
  foldWithMap,
  resolveDateWord,
  parseShortSyntax,
  stripPhrase,
} from '../src/tasks'

const NOW = '2026-11-30T09:00:00.000Z' // a Monday

/** Resolve a whole phrase typed alone. */
function one(text: string, now = NOW, weekStart?: number) {
  const m = findNaturalPhrases(text, now, { weekStart })
  expect(m, `no match for "${text}"`).toHaveLength(1)
  return m[0]!
}

describe('English phrases', () => {
  const table: Array<[string, string]> = [
    ['today', '2026-11-30'],
    ['tomorrow', '2026-12-01'],
    ['day after tomorrow', '2026-12-02'],
    ['in 3 days', '2026-12-03'],
    ['in two weeks', '2026-12-14'],
    ['in 1 month', '2026-12-30'],
    ['in 2 years', '2028-11-30'],
    ['next monday', '2026-12-07'],
    ['next friday', '2026-12-04'],
    ['this monday', '2026-11-30'],
    ['this friday', '2026-12-04'],
    ['friday', '2026-12-04'],
    ['monday', '2026-12-07'],
    ['next week', '2026-12-07'],
    ['next month', '2026-12-01'],
  ]
  for (const [phrase, day] of table) {
    it(`"${phrase}" is ${day}`, () => expect(one(phrase).day).toBe(day))
  }
  it('a bare weekday is a suggestion, an explicit one is exact', () => {
    expect(one('friday').confidence).toBe('suggest')
    expect(one('next friday').confidence).toBe('exact')
    expect(one('in 3 days').confidence).toBe('exact')
  })
  it('next week follows the week start', () => {
    expect(one('next week', NOW, 6).day).toBe('2026-12-05') // Saturday start
    expect(one('next week', NOW, 0).day).toBe('2026-12-06') // Sunday start
    expect(one('next week', NOW, 1).day).toBe('2026-12-07')
  })
  it('clamps months to the end of the month', () => {
    expect(one('in 1 month', '2026-01-31T10:00:00Z').day).toBe('2026-02-28')
    expect(one('in 1 month', '2028-01-31T10:00:00Z').day).toBe('2028-02-29')
  })
})

describe('English repeats', () => {
  it('every day, week, month, year', () => {
    expect(one('every day').repeat).toMatchObject({ cycle: 'd', interval: 1 })
    expect(one('every week').repeat).toMatchObject({ cycle: 'w', interval: 1 })
    expect(one('every month').repeat).toMatchObject({ cycle: 'm', interval: 1 })
    expect(one('every year').repeat).toMatchObject({ cycle: 'y', interval: 1 })
  })
  it('every weekday is Monday to Friday', () => {
    expect(one('every weekday').repeat).toMatchObject({ cycle: 'w', weekdaysOnly: true })
  })
  it('every weekday name starts on the next one, today included', () => {
    const m = one('every monday')
    expect(m.repeat).toMatchObject({ cycle: 'w', interval: 1, weekday: 1 })
    expect(m.day).toBe('2026-11-30')
    expect(one('every friday').day).toBe('2026-12-04')
  })
  it('every N units', () => {
    expect(one('every 2 weeks').repeat).toMatchObject({ cycle: 'w', interval: 2 })
    expect(one('every three days').repeat).toMatchObject({ cycle: 'd', interval: 3 })
  })
})

describe('Arabic phrases (at least 40 forms)', () => {
  const table: Array<[string, string]> = [
    ['اليوم', '2026-11-30'],
    ['غدا', '2026-12-01'],
    ['غدًا', '2026-12-01'],
    ['غداً', '2026-12-01'],
    ['بكرة', '2026-12-01'],
    ['بكرا', '2026-12-01'],
    ['بعد غد', '2026-12-02'],
    ['بعد غدٍ', '2026-12-02'],
    ['بعد بكرة', '2026-12-02'],
    ['بعد ٣ أيام', '2026-12-03'],
    ['بعد 3 ايام', '2026-12-03'],
    ['بعد ثلاثة أيام', '2026-12-03'],
    ['بعد يومين', '2026-12-02'],
    ['بعد أسبوع', '2026-12-07'],
    ['بعد اسبوع', '2026-12-07'],
    ['بعد أسبوعين', '2026-12-14'],
    ['بعد ۲ أسابيع', '2026-12-14'],
    ['بعد شهر', '2026-12-30'],
    ['بعد شهرين', '2027-01-30'],
    ['بعد سنة', '2027-11-30'],
    ['بعد سنتين', '2028-11-30'],
    ['بعد ١٠ أيام', '2026-12-10'],
    ['الأحد القادم', '2026-12-06'],
    ['الاحد القادم', '2026-12-06'],
    ['الأحد الجاي', '2026-12-06'],
    ['الاثنين القادم', '2026-12-07'],
    ['الإثنين القادم', '2026-12-07'],
    ['الاتنين القادم', '2026-12-07'],
    ['الثلاثاء القادم', '2026-12-01'],
    ['الأربعاء القادم', '2026-12-02'],
    ['الخميس القادم', '2026-12-03'],
    ['الجمعة القادمة', '2026-12-04'],
    ['الجمعه القادمه', '2026-12-04'],
    ['السبت القادم', '2026-12-05'],
    ['السبت المقبل', '2026-12-05'],
    ['يوم الجمعة', '2026-12-04'],
    ['الجمعة', '2026-12-04'],
    ['الأسبوع القادم', '2026-12-07'],
    ['الشهر القادم', '2026-12-01'],
    ['الشهر المقبل', '2026-12-01'],
    ['الخميس', '2026-12-03'],
    ['يوم السبت', '2026-12-05'],
  ]
  expect(table.length).toBeGreaterThanOrEqual(40)
  for (const [phrase, day] of table) {
    it(`"${phrase}" is ${day}`, () => expect(one(phrase).day).toBe(day))
  }
  it('a bare weekday is a suggestion; with the next word it is exact', () => {
    expect(one('الجمعة').confidence).toBe('suggest')
    expect(one('الجمعة القادمة').confidence).toBe('exact')
    expect(one('بعد ٣ أيام').confidence).toBe('exact')
  })
  it('the word "يوم" before a weekday is part of the phrase', () => {
    const text = 'موعد يوم الجمعة'
    const m = one(text)
    expect(text.slice(m.start, m.end)).toBe('يوم الجمعة')
  })
  it('next week follows the week start, Saturday in regional settings', () => {
    expect(one('الأسبوع القادم', NOW, 6).day).toBe('2026-12-05')
  })
})

describe('Arabic repeats', () => {
  it('كل يوم, أسبوع, شهر, سنة', () => {
    expect(one('كل يوم').repeat).toMatchObject({ cycle: 'd', interval: 1 })
    expect(one('كل أسبوع').repeat).toMatchObject({ cycle: 'w', interval: 1 })
    expect(one('كل شهر').repeat).toMatchObject({ cycle: 'm', interval: 1 })
    expect(one('كل سنة').repeat).toMatchObject({ cycle: 'y', interval: 1 })
  })
  it('كل and a weekday, with or without the article', () => {
    expect(one('كل جمعة').repeat).toMatchObject({ cycle: 'w', weekday: 5 })
    expect(one('كل جمعة').day).toBe('2026-12-04')
    expect(one('كل الاثنين').repeat).toMatchObject({ weekday: 1 })
    expect(one('كل الاثنين').day).toBe('2026-11-30')
  })
  it('كل with a count', () => {
    expect(one('كل ٣ أيام').repeat).toMatchObject({ cycle: 'd', interval: 3 })
    expect(one('كل ثلاثة أيام').repeat).toMatchObject({ cycle: 'd', interval: 3 })
    expect(one('كل 2 اسبوع').repeat).toMatchObject({ cycle: 'w', interval: 2 })
  })
})

describe('offsets, mixed text and protection', () => {
  it('keeps offsets exact with tashkeel in the text', () => {
    const text = 'اتصل بسامي غدًا مساءً'
    const m = one(text)
    expect(text.slice(m.start, m.end)).toBe('غدًا')
    expect(m.raw).toBe('غدًا')
  })
  it('finds Latin phrases next to Arabic words', () => {
    const text = 'Call أحمد tomorrow about السعر'
    const m = one(text)
    expect(text.slice(m.start, m.end)).toBe('tomorrow')
  })
  it('does not match inside quotes or after a backslash', () => {
    expect(findNaturalPhrases('read "tomorrow never dies" friday', NOW).map((m) => m.raw)).toEqual([
      'friday',
    ])
    expect(findNaturalPhrases('buy \\tomorrow', NOW)).toEqual([])
  })
  it('does not match sigil tokens or parts of words', () => {
    expect(findNaturalPhrases('@tomorrow #today +friday', NOW)).toEqual([])
    expect(findNaturalPhrases('todayish mondayfy', NOW)).toEqual([])
  })
  it('finds several phrases in text order without overlap', () => {
    const m = findNaturalPhrases('every friday starting tomorrow', NOW)
    expect(m.map((x) => [x.kind, x.raw])).toEqual([
      ['repeat', 'every friday'],
      ['date', 'tomorrow'],
    ])
  })
  it('strips an accepted phrase and tidies spaces', () => {
    const text = 'pay rent   tomorrow  please'
    expect(stripPhrase(text, one(text))).toBe('pay rent please')
    const ar = 'ادفع الايجار غدا'
    expect(stripPhrase(ar, one(ar))).toBe('ادفع الايجار')
  })
  it('never throws on junk', () => {
    for (const junk of ['', ' ', '\u0000', 'بعد', 'كل', 'in', 'every', '\\', '"', 'next']) {
      expect(() => findNaturalPhrases(junk, NOW)).not.toThrow()
    }
    expect(findNaturalPhrases('tomorrow', 'not a date')).toEqual([])
  })
})

describe('folding', () => {
  it('drops marks, folds letters and digits', () => {
    expect(foldText('أَسْبُوعٍ')).toBe('اسبوع')
    expect(foldText('الجمعة')).toBe('الجمعه')
    expect(foldText('٣۲')).toBe('32')
    expect(foldText('Tomorrow')).toBe('tomorrow')
  })
  it('maps every folded char back to the original', () => {
    const { folded, map } = foldWithMap('غدًا')
    expect(folded).toBe('غدا')
    expect(map).toEqual([0, 1, 3])
  })
})

describe('the @ grammar understands Arabic words and digits', () => {
  it('resolves @غدا, @اليوم, @بكرة and @+٣', () => {
    expect(resolveDateWord('غدا', NOW)).toBe('2026-12-01')
    expect(resolveDateWord('اليوم', NOW)).toBe('2026-11-30')
    expect(resolveDateWord('بكرة', NOW)).toBe('2026-12-01')
    expect(resolveDateWord('+٣', NOW)).toBe('2026-12-03')
    expect(resolveDateWord('٢٠٢٦-١٢-٢٤', NOW)).toBe('2026-12-24')
  })
  it('keeps the Latin grammar and still rejects nonsense', () => {
    expect(resolveDateWord('tom', NOW)).toBe('2026-12-01')
    expect(resolveDateWord('whenever', NOW)).toBeNull()
    expect(resolveDateWord('2026-02-31', NOW)).toBeNull()
  })
  it('parses a whole line', () => {
    const p = parseShortSyntax('اشتري حليب @غدا #بيت', NOW)
    expect(p.due?.day).toBe('2026-12-01')
    expect(p.tags).toEqual(['بيت'])
    expect(p.title).toBe('اشتري حليب')
  })
})
