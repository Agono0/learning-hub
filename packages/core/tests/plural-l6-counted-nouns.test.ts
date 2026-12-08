import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { expectEnglishCopy } from './support/english-copy'

/**
 * The eleven counted nouns the l6-learning-capture classification left on the list (PR #6890).
 *
 * Every one of them is a duration or an xp total, and the interesting part is that the same noun needs
 * a different dual depending on what governs it: «دقيقتان» standing alone (`l6.pace.noDays`,
 * `l6.catchUp.plus`), «دقيقتين» after «بمعدل» or «نحو» (`l6.catchUp.clearNow`, `l6.pace.default`), and
 * the accusative dual where the numeral is the object (`l6.pace.over`). One block per position, not one
 * block per noun.
 *
 * Isolation is off here for the same reason as in the l3 and s4 tests.
 */
const ar = (key: string, params: Record<string, string | number>) =>
  createTranslator('ar').t(key, params, { isolate: false })

type Case = [key: string, params: Record<string, string | number>, expected: string]

const cases: Case[] = [
  [
    'l6.catchUp.clearNow',
    { min: 1, date: '2026-01-01' },
    'بمعدل دقيقة واحدة يومياً تنتهي في 2026-01-01.',
  ],
  [
    'l6.catchUp.clearNow',
    { min: 2, date: '2026-01-01' },
    'بمعدل دقيقتين يومياً تنتهي في 2026-01-01.',
  ],
  [
    'l6.catchUp.clearNow',
    { min: 3, date: '2026-01-01' },
    'بمعدل 3 دقائق يومياً تنتهي في 2026-01-01.',
  ],
  [
    'l6.catchUp.clearNow',
    { min: 20, date: '2026-01-01' },
    'بمعدل 20 دقيقة يومياً تنتهي في 2026-01-01.',
  ],
  [
    'l6.catchUp.clearRaised',
    { min: 1, date: '2026-01-01' },
    'بمعدل دقيقة واحدة يومياً تنتهي في 2026-01-01.',
  ],
  [
    'l6.catchUp.clearRaised',
    { min: 2, date: '2026-01-01' },
    'بمعدل دقيقتين يومياً تنتهي في 2026-01-01.',
  ],
  [
    'l6.catchUp.clearRaised',
    { min: 3, date: '2026-01-01' },
    'بمعدل 3 دقائق يومياً تنتهي في 2026-01-01.',
  ],
  [
    'l6.catchUp.clearRaised',
    { min: 20, date: '2026-01-01' },
    'بمعدل 20 دقيقة يومياً تنتهي في 2026-01-01.',
  ],
  ['l6.catchUp.plus', { min: 1 }, 'دقيقة واحدة إضافية'],
  ['l6.catchUp.plus', { min: 2 }, 'دقيقتان إضافيتان'],
  ['l6.catchUp.plus', { min: 3 }, '3 دقائق إضافية'],
  ['l6.catchUp.plus', { min: 11 }, '11 دقيقة إضافية'],
  [
    'l6.closeOut.left',
    { min: 1 },
    'لم تُنجز دقيقة واحدة من المخطط. خطتك ومواعيد المراجعة لم تتغير.',
  ],
  ['l6.closeOut.left', { min: 2 }, 'لم تُنجز دقيقتين من المخطط. خطتك ومواعيد المراجعة لم تتغير.'],
  ['l6.closeOut.left', { min: 3 }, 'لم تُنجز 3 دقائق من المخطط. خطتك ومواعيد المراجعة لم تتغير.'],
  ['l6.pace.noDays', { min: 1 }, 'تبقّى دقيقة واحدة من الدروس ولا توجد أيام دراسة قبل الامتحان.'],
  ['l6.pace.noDays', { min: 2 }, 'تبقّى دقيقتان من الدروس ولا توجد أيام دراسة قبل الامتحان.'],
  ['l6.pace.noDays', { min: 3 }, 'تبقّى 3 دقائق من الدروس ولا توجد أيام دراسة قبل الامتحان.'],
  ['l6.pace.perDay', { min: 30, days: 1 }, '30 دقيقة لكل يوم دراسة على مدى يوم واحد.'],
  ['l6.pace.perDay', { min: 30, days: 2 }, '30 دقيقة لكل يوم دراسة على مدى يومين.'],
  ['l6.pace.perDay', { min: 30, days: 5 }, '30 دقيقة لكل يوم دراسة على مدى 5 أيام.'],
  ['l6.pace.perDay', { min: 2, days: 2 }, 'دقيقتان لكل يوم دراسة على مدى يومين.'],
  ['l6.pace.over', { min: 1, pct: 10 }, 'هذا يزيد دقيقة واحدة يومياً (10%) عن طاقتك.'],
  ['l6.pace.over', { min: 2, pct: 10 }, 'هذا يزيد دقيقتين يومياً (10%) عن طاقتك.'],
  ['l6.pace.over', { min: 3, pct: 10 }, 'هذا يزيد 3 دقائق يومياً (10%) عن طاقتك.'],
  ['l6.pace.default', { minutes: 1 }, 'بقي نحو دقيقة واحدة بمعدل متوسط'],
  ['l6.pace.default', { minutes: 2 }, 'بقي نحو دقيقتين بمعدل متوسط'],
  ['l6.pace.default', { minutes: 3 }, 'بقي نحو 3 دقائق بمعدل متوسط'],
  ['l6.pace.own', { minutes: 1 }, 'بقي نحو دقيقة واحدة بمعدلك'],
  ['l6.pace.own', { minutes: 2 }, 'بقي نحو دقيقتين بمعدلك'],
  ['l6.pace.own', { minutes: 11 }, 'بقي نحو 11 دقيقة بمعدلك'],
  ['l6.epub.shortSections', { value: 1 }, 'تم تجاوز قسم قصير واحد.'],
  ['l6.epub.shortSections', { value: 2 }, 'تم تجاوز قسمين قصيرين.'],
  ['l6.epub.shortSections', { value: 3 }, 'تم تجاوز 3 أقسام قصيرة.'],
  ['l6.epub.shortSections', { value: 11 }, 'تم تجاوز 11 قسمًا قصيرًا.'],
  ['l6.motivation.seasonXp', { xp: 1 }, 'نقطة موسم واحدة'],
  ['l6.motivation.seasonXp', { xp: 2 }, 'نقطتا موسم'],
  ['l6.motivation.seasonXp', { xp: 3 }, '3 نقاط موسم'],
  ['l6.motivation.seasonXp', { xp: 11 }, '11 نقطة موسم'],
]

describe('the l6 counted nouns', () => {
  it.each(cases)('%s reads %o in the right category', (key, params, expected) => {
    expect(ar(key, params)).toBe(expected)
  })
})

describe('what the blocks are for', () => {
  it('reads differently at one, two, few and many for every key it covers', () => {
    for (const key of new Set(cases.map(([key]) => key))) {
      const forms = [1, 2, 3, 11].map((n) =>
        createTranslator('ar').t(
          key,
          { min: n, minutes: n, days: n, value: n, xp: n, date: '2026-01-01', pct: 10 },
          { isolate: false },
        ),
      )
      expect(new Set(forms).size, key).toBe(4)
    }
  })

  it('keeps the English side interpolating', () => {
    for (const [key, params] of [
      ['l6.pace.perDay', { min: 30, days: 5 }],
      ['l6.motivation.seasonXp', { xp: 11 }],
    ] as const) {
      expectEnglishCopy(key, params)
    }
  })
})
