/**
 * The counted strings of the sitting review's practice block, in every Arabic
 * category the CLDR rules give, not only the ones a screenshot happened to show.
 *
 * Arabic has six plural categories: zero (0), one (1), two (2), few (3-10),
 * many (11-99) and other (100 and fractions). The four counters under the block
 * and the one refusal line all carry all six, so this file renders each of them
 * at 0, 1, 2, 3, 11 and 100 and pins the exact Arabic text, then does the same
 * for English, which has one and other only.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator, pluralCategory, validateMessage } from '../src/i18n'
import { en } from '../src/i18n/catalogs/lanes/l8-platform-a11y'
import { ar } from '../src/i18n/catalogs/lanes/l8-platform-a11y.ar'

/** The catalog wraps every interpolated value in FSI/PDI for Arabic (src/i18n/isolate.ts); these cases assert the wrapped form. */
const iso = (value: string | number) => `\u2068${value}\u2069`

const COUNTS = [0, 1, 2, 3, 11, 100]
const CATEGORIES = ['zero', 'one', 'two', 'few', 'many', 'other']

/** Every counted string this PR writes, with the Arabic text each count renders. */
const ARABIC: Array<{ key: string; text: string[] }> = [
  {
    key: 'exam.review.practice',
    text: [
      'تدرّب على الأسئلة المفقودة',
      'تدرّب على سؤال واحد أخطأت فيه',
      'تدرّب على سؤالين أخطأت فيهما',
      `تدرّب على ${iso(3)} أسئلة أخطأت فيها`,
      `تدرّب على ${iso(11)} سؤالا أخطأت فيها`,
      `تدرّب على ${iso(100)} سؤال أخطأت فيه`,
    ],
  },
  {
    key: 'exam.review.practiceWrong',
    text: [
      'لا خاطئة',
      'إجابة واحدة خاطئة',
      'إجابتان خاطئتان',
      `${iso(3)} إجابات خاطئة`,
      `${iso(11)} إجابة خاطئة`,
      `${iso(100)} إجابة خاطئة`,
    ],
  },
  {
    key: 'exam.review.practiceBlank',
    text: [
      'لا شيء بلا إجابة',
      'سؤال واحد بلا إجابة',
      'سؤالان بلا إجابة',
      `${iso(3)} أسئلة بلا إجابة`,
      `${iso(11)} سؤالا بلا إجابة`,
      `${iso(100)} سؤال بلا إجابة`,
    ],
  },
  {
    key: 'exam.review.practiceLate',
    text: [
      'لا إجابات متأخرة',
      'إجابة واحدة متأخرة',
      'إجابتان متأخرتان',
      `${iso(3)} إجابات متأخرة`,
      `${iso(11)} إجابة متأخرة`,
      `${iso(100)} إجابة متأخرة`,
    ],
  },
  {
    key: 'exam.review.practiceUnavailable',
    text: [
      'لا يمكن مراجعة أي من الأسئلة المفقودة الآن: موقوفة أو مدفونة.',
      'سؤال مفقود واحد لا يمكن مراجعته الآن: موقوف أو مدفون.',
      'سؤالان مفقودان لا يمكن مراجعتهما الآن: موقوفان أو مدفونان.',
      `${iso(3)} أسئلة مفقودة لا يمكن مراجعتها الآن: موقوفة أو مدفونة.`,
      `${iso(11)} سؤالا مفقودا لا يمكن مراجعته الآن: موقوفة أو مدفونة.`,
      `${iso(100)} سؤال مفقود لا يمكن مراجعته الآن: موقوفة أو مدفونة.`,
    ],
  },
]

/** English has two categories, so the pairs are one then other. */
const ENGLISH: Array<{ key: string; one: string; other: string }> = [
  {
    key: 'exam.review.practice',
    one: 'Practise 1 missed question',
    other: 'Practise 3 missed questions',
  },
  { key: 'exam.review.practiceWrong', one: '1 wrong', other: '3 wrong' },
  { key: 'exam.review.practiceBlank', one: '1 not answered', other: '3 not answered' },
  { key: 'exam.review.practiceLate', one: '1 answered too late', other: '3 answered too late' },
  {
    key: 'exam.review.practiceUnavailable',
    one: '1 missed question cannot be reviewed now: suspended or buried.',
    other: '3 missed questions cannot be reviewed now: suspended or buried.',
  },
]

describe('the practice block counters in Arabic', () => {
  it('runs the six counts through the six categories', () => {
    expect(COUNTS.map((n) => pluralCategory('ar', n))).toEqual(CATEGORIES)
  })

  it('carries all six categories in each template, so no count falls back', () => {
    for (const { key } of ARABIC) {
      expect({ key, problems: validateMessage('ar', ar[key]) }).toEqual({ key, problems: [] })
    }
  })

  for (const { key, text } of ARABIC) {
    it(`${key} renders 0, 1, 2, 3, 11 and 100`, () => {
      const t = createTranslator('ar')
      expect(COUNTS.map((count) => t.t(key, { count }))).toEqual(text)
    })
  }

  it('never prints a bare placeholder or the raw template', () => {
    const t = createTranslator('ar')
    for (const { key } of ARABIC) {
      for (const count of COUNTS) {
        const out = t.t(key, { count })
        expect(out).not.toContain('plural')
        expect(out).not.toContain('{count')
      }
    }
  })
})

describe('the practice block counters in English', () => {
  it('uses one and other', () => {
    const t = createTranslator('en')
    for (const { key, one, other } of ENGLISH) {
      expect({ key, one: t.t(key, { count: 1 }), other: t.t(key, { count: 3 }) }).toEqual({
        key,
        one,
        other,
      })
    }
  })

  it('has the same keys in both locales', () => {
    for (const { key } of ARABIC) expect(en[key]).toBeTypeOf('string')
  })
})

describe('the answer-change summary in Arabic', () => {
  const text = [
    `لم تتغير أي إجابة: صارت ${iso(4)} صحيحة وصارت ${iso(2)} خاطئة.`,
    `إجابة واحدة تغيرت: صارت ${iso(4)} صحيحة وصارت ${iso(2)} خاطئة.`,
    `إجابتان تغيرتا: صارت ${iso(4)} صحيحة وصارت ${iso(2)} خاطئة.`,
    `${iso(3)} إجابات تغيرت: صارت ${iso(4)} صحيحة وصارت ${iso(2)} خاطئة.`,
    `${iso(11)} إجابة تغيرت: صارت ${iso(4)} صحيحة وصارت ${iso(2)} خاطئة.`,
    `${iso(100)} إجابة تغيرت: صارت ${iso(4)} صحيحة وصارت ${iso(2)} خاطئة.`,
  ]

  it('carries all six categories', () => {
    expect(validateMessage('ar', ar['exam.insights.changesSummary'])).toEqual([])
  })

  it('renders 0, 1, 2, 3, 11 and 100 with the right tail', () => {
    const t = createTranslator('ar')
    const out = COUNTS.map((count) =>
      t.t('exam.insights.changesSummary', { count, right: 4, wrong: 2 }),
    )
    expect(out).toEqual(text)
  })
})

describe('the four counters this lane kept fixed-form until the parity fix landed', () => {
  const SIMPLE = [
    {
      key: 'exam.profiles.sections',
      text: [
        'لا أقسام',
        'قسم واحد',
        'قسمان',
        `${iso(3)} أقسام`,
        `${iso(11)} قسمًا`,
        `${iso(100)} قسم`,
      ],
    },
    {
      key: 'exam.cal.periods',
      text: [
        'لا فترات',
        'فترة واحدة',
        'فترتان',
        `${iso(3)} فترات`,
        `${iso(11)} فترة`,
        `${iso(100)} فترة`,
      ],
    },
  ]

  for (const { key, text } of SIMPLE) {
    it(`${key} renders all six Arabic categories`, () => {
      const t = createTranslator('ar')
      expect(validateMessage('ar', ar[key])).toEqual([])
      expect(COUNTS.map((count) => t.t(key, { count }))).toEqual(text)
    })
  }

  it('exam.packs.total keeps its KB argument in every category', () => {
    const t = createTranslator('ar')
    expect(validateMessage('ar', ar['exam.packs.total'])).toEqual([])
    const text = [
      `لا حزم، ${iso(512)} كيلوبايت إجمالا`,
      `حزمة واحدة، ${iso(512)} كيلوبايت إجمالا`,
      `حزمتان، ${iso(512)} كيلوبايت إجمالا`,
      `${iso(3)} حزم، ${iso(512)} كيلوبايت إجمالا`,
      `${iso(11)} حزمة، ${iso(512)} كيلوبايت إجمالا`,
      `${iso(100)} حزمة، ${iso(512)} كيلوبايت إجمالا`,
    ]
    expect(COUNTS.map((count) => t.t('exam.packs.total', { count, kb: 512 }))).toEqual(text)
  })

  it('exam.review.practiceCapped pluralises both its counts', () => {
    const t = createTranslator('ar')
    expect(validateMessage('ar', ar['exam.review.practiceCapped'])).toEqual([])
    const head = 'قائمة المراجعة تقبل '
    const tail = ' في المرة: هذه أول '
    const forms: Array<[string, string]> = [
      ['لا بطاقات', 'لا شيء'],
      ['بطاقة واحدة', 'بطاقة'],
      ['بطاقتين', 'بطاقتين'],
      [`${iso(3)} بطاقات`, `${iso(3)} بطاقات`],
      [`${iso(11)} بطاقة`, `${iso(11)} بطاقة`],
      [`${iso(100)} بطاقة`, `${iso(100)} بطاقة`],
    ]
    const text = forms.map(([limit, count]) => head + limit + tail + count + ` من ${iso(34)}.`)
    expect(
      COUNTS.map((count) => t.t('exam.review.practiceCapped', { count, limit: count, total: 34 })),
    ).toEqual(text)
  })

  it('the English side reads at every count', () => {
    const t = createTranslator('en')
    expect(t.t('exam.profiles.sections', { count: 1 })).toBe('1 section')
    expect(t.t('exam.profiles.sections', { count: 3 })).toBe('3 sections')
    expect(t.t('exam.cal.periods', { count: 1 })).toBe('1 period')
    expect(t.t('exam.cal.periods', { count: 3 })).toBe('3 periods')
    expect(t.t('exam.packs.total', { count: 1, kb: 512 })).toBe('1 pack, 512 KB in all')
    expect(t.t('exam.packs.total', { count: 3, kb: 512 })).toBe('3 packs, 512 KB in all')
    expect(t.t('exam.review.practiceCapped', { count: 3, limit: 20, total: 34 })).toBe(
      'The review queue takes 20 cards at a time: this is the first 3 of 34.',
    )
  })
})

describe('exam.review.practiceCapped renders the sentence a user sees', () => {
  /**
   * Two sibling plural blocks: English pluralises {limit} and keeps {count}
   * bare, Arabic pluralises both. Placeholder parity cannot see a sentence that
   * changed while every placeholder still matches, so the sentence itself is
   * pinned here at limit 1, 2, 3 and 11, each with count 0 and 1.
   */
  const CASES: Array<{ limit: number; count: number; en: string; ar: string }> = [
    {
      limit: 1,
      count: 0,
      en: 'The review queue takes 1 card at a time: this is the first 0 of 34.',
      ar: `قائمة المراجعة تقبل بطاقة واحدة في المرة: هذه أول لا شيء من ${iso(34)}.`,
    },
    {
      limit: 1,
      count: 1,
      en: 'The review queue takes 1 card at a time: this is the first of 34.',
      ar: `قائمة المراجعة تقبل بطاقة واحدة في المرة: هذه أول بطاقة من ${iso(34)}.`,
    },
    {
      limit: 2,
      count: 0,
      en: 'The review queue takes 2 cards at a time: this is the first 0 of 34.',
      ar: `قائمة المراجعة تقبل بطاقتين في المرة: هذه أول لا شيء من ${iso(34)}.`,
    },
    {
      limit: 2,
      count: 1,
      en: 'The review queue takes 2 cards at a time: this is the first of 34.',
      ar: `قائمة المراجعة تقبل بطاقتين في المرة: هذه أول بطاقة من ${iso(34)}.`,
    },
    {
      limit: 3,
      count: 0,
      en: 'The review queue takes 3 cards at a time: this is the first 0 of 34.',
      ar: `قائمة المراجعة تقبل ${iso(3)} بطاقات في المرة: هذه أول لا شيء من ${iso(34)}.`,
    },
    {
      limit: 3,
      count: 1,
      en: 'The review queue takes 3 cards at a time: this is the first of 34.',
      ar: `قائمة المراجعة تقبل ${iso(3)} بطاقات في المرة: هذه أول بطاقة من ${iso(34)}.`,
    },
    {
      limit: 11,
      count: 0,
      en: 'The review queue takes 11 cards at a time: this is the first 0 of 34.',
      ar: `قائمة المراجعة تقبل ${iso(11)} بطاقة في المرة: هذه أول لا شيء من ${iso(34)}.`,
    },
    {
      limit: 11,
      count: 1,
      en: 'The review queue takes 11 cards at a time: this is the first of 34.',
      ar: `قائمة المراجعة تقبل ${iso(11)} بطاقة في المرة: هذه أول بطاقة من ${iso(34)}.`,
    },
  ]

  it('renders the sentence a user sees, both languages, eight combinations', () => {
    const tEn = createTranslator('en')
    const tAr = createTranslator('ar')
    for (const c of CASES) {
      const vars = { limit: c.limit, count: c.count, total: 34 }
      expect(tEn.t('exam.review.practiceCapped', vars)).toBe(c.en)
      expect(tAr.t('exam.review.practiceCapped', vars)).toBe(c.ar)
    }
  })
})
