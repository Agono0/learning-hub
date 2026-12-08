import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { expectEnglishCopy } from './support/english-copy'

/**
 * The twenty counted nouns the l3-designer-settings classification left on the list (PR #6887).
 *
 * Each held one fixed Arabic form for a number that changes the noun: "{days} يوم" is right for 11 to
 * 99 and wrong for 1, 2 and 3. Every value now selects on the count with all six Arabic categories,
 * and these cases pin the categories that actually differ - one, two, few and many - so a value that
 * quietly reverts to a fixed form fails here rather than shipping.
 *
 * Isolation is off in these cases: the bidi wrapper around each interpolated value is asserted in
 * `database-range-and-minutes-messages.test.ts`, and it would only bury the Arabic being checked.
 */
const ar = (key: string, params: Record<string, string | number>) =>
  createTranslator('ar').t(key, params, { isolate: false })

type Case = [key: string, params: Record<string, string | number>, expected: string]

const cases: Case[] = [
  ['dash.stat.best', { days: 1 }, 'الأفضل يوم واحد'],
  ['dash.stat.best', { days: 2 }, 'الأفضل يومان'],
  ['dash.stat.best', { days: 3 }, 'الأفضل 3 أيام'],
  ['dash.stat.best', { days: 11 }, 'الأفضل 11 يومًا'],
  ['dash.stats.bestOf', { days: 1 }, '/ يوم واحد'],
  ['dash.stats.bestOf', { days: 3 }, '/ 3 أيام'],
  ['dash.quick.title', { seconds: 1 }, 'مراجعة في ثانية واحدة'],
  ['dash.quick.title', { seconds: 2 }, 'مراجعة في ثانيتين'],
  ['dash.quick.title', { seconds: 3 }, 'مراجعة في 3 ثوانٍ'],
  ['dash.quick.title', { seconds: 11 }, 'مراجعة في 11 ثانية'],
  ['dash.action.focus.meta', { done: 0, goal: 1 }, '0 من دقيقة واحدة النهارده'],
  ['dash.action.focus.meta', { done: 1, goal: 2 }, '1 من دقيقتين النهارده'],
  ['dash.action.focus.meta', { done: 2, goal: 3 }, '2 من 3 دقائق النهارده'],
  ['dash.action.focus.meta', { done: 5, goal: 11 }, '5 من 11 دقيقة النهارده'],
  ['dash.action.focus.met', { done: 1 }, 'الهدف اتحقق. دقيقة واحدة النهارده'],
  ['dash.action.focus.met', { done: 2 }, 'الهدف اتحقق. دقيقتان النهارده'],
  ['dash.action.focus.met', { done: 3 }, 'الهدف اتحقق. 3 دقائق النهارده'],
  ['dash.action.focus.met', { done: 11 }, 'الهدف اتحقق. 11 دقيقة النهارده'],
  ['dash.stat.ofGoal', { goal: 1 }, 'من هدف دقيقة واحدة'],
  ['dash.stat.ofGoal', { goal: 2 }, 'من هدف دقيقتين'],
  ['dash.stat.ofGoal', { goal: 3 }, 'من هدف 3 دقائق'],
  ['dash.stat.ofGoal', { goal: 11 }, 'من هدف 11 دقيقة'],
  ['settings.calendar.timeFormat.option.12h', { hours: 1 }, 'ساعة واحدة'],
  ['settings.calendar.timeFormat.option.12h', { hours: 2 }, 'ساعتان'],
  ['settings.calendar.timeFormat.option.12h', { hours: 3 }, '3 ساعات'],
  ['settings.calendar.timeFormat.option.24h', { hours: 1 }, 'ساعة واحدة'],
  ['settings.calendar.timeFormat.option.24h', { hours: 2 }, 'ساعتان'],
  ['settings.calendar.timeFormat.option.24h', { hours: 3 }, '3 ساعات'],
  ['settings.calendar.timeFormat.option.12h', { hours: 12 }, '12 ساعة'],
  ['settings.calendar.timeFormat.option.24h', { hours: 24 }, '24 ساعة'],
  [
    'settings.fsrs.weights.label',
    { weights: 1 },
    'وزن واحد لنظام FSRS-6 (مفصولة بفواصل، متوافقة مع Anki)',
  ],
  [
    'settings.fsrs.weights.label',
    { weights: 2 },
    'وزنان لنظام FSRS-6 (مفصولة بفواصل، متوافقة مع Anki)',
  ],
  [
    'settings.fsrs.weights.label',
    { weights: 3 },
    '3 أوزان لنظام FSRS-6 (مفصولة بفواصل، متوافقة مع Anki)',
  ],
  [
    'settings.fsrs.weights.label',
    { weights: 21 },
    '21 وزنًا لنظام FSRS-6 (مفصولة بفواصل، متوافقة مع Anki)',
  ],
  ['settings.fsrs.msg.saved', { weights: 1, suffix: '' }, 'تم حفظ وزن واحد مخصص.'],
  ['settings.fsrs.msg.saved', { weights: 2, suffix: '' }, 'تم حفظ وزنين مخصصين.'],
  ['settings.fsrs.msg.saved', { weights: 3, suffix: '' }, 'تم حفظ 3 أوزان مخصصة.'],
  ['settings.fsrs.msg.saved', { weights: 21, suffix: '' }, 'تم حفظ 21 وزنًا مخصصًا.'],
  [
    'settings.fsrs.msg.need',
    { min: 1, current: 5 },
    'يلزم انتقال واحد متباعد على الأقل لتخصيص الأوزان (حاليًا 5).',
  ],
  [
    'settings.fsrs.msg.need',
    { min: 2, current: 5 },
    'يلزم انتقالين متباعدين على الأقل لتخصيص الأوزان (حاليًا 5).',
  ],
  [
    'settings.fsrs.msg.need',
    { min: 3, current: 5 },
    'يلزم 3 انتقالات متباعدة على الأقل لتخصيص الأوزان (حاليًا 5).',
  ],
  [
    'settings.fsrs.msg.need',
    { min: 11, current: 5 },
    'يلزم 11 انتقالًا متباعدًا على الأقل لتخصيص الأوزان (حاليًا 5).',
  ],
  [
    'settings.fsrs.msg.need',
    { min: 400, current: 5 },
    'يلزم 400 انتقال متباعد على الأقل لتخصيص الأوزان (حاليًا 5).',
  ],
  ['settings.fsrs.msg.personalized', { weights: 1, suffix: '' }, 'تم تخصيص وزن واحد لنظام FSRS-6.'],
  ['settings.fsrs.msg.personalized', { weights: 2, suffix: '' }, 'تم تخصيص وزنين لنظام FSRS-6.'],
  ['settings.fsrs.msg.personalized', { weights: 3, suffix: '' }, 'تم تخصيص 3 أوزان لنظام FSRS-6.'],
  ['settings.fsrs.msg.personalized', { weights: 21, suffix: '' }, 'تم تخصيص 21 وزنًا لنظام FSRS-6.'],
  [
    'settings.reminders.kind.curriculum_nudge',
    { days: 1 },
    'إشعار المنهج (خامل منذ يوم واحد أو أكثر)',
  ],
  [
    'settings.reminders.kind.curriculum_nudge',
    { days: 2 },
    'إشعار المنهج (خامل منذ يومين أو أكثر)',
  ],
  [
    'settings.reminders.kind.curriculum_nudge',
    { days: 3 },
    'إشعار المنهج (خامل منذ 3 أيام أو أكثر)',
  ],
  [
    'settings.reminders.kind.curriculum_nudge',
    { days: 11 },
    'إشعار المنهج (خامل منذ 11 يومًا أو أكثر)',
  ],
  ['rooms.guild.memberXp', { xp: 1 }, 'نقطة خبرة واحدة'],
  ['rooms.guild.memberXp', { xp: 2 }, 'نقطتا خبرة'],
  ['rooms.guild.memberXp', { xp: 3 }, '3 نقاط خبرة'],
  ['rooms.guild.memberXp', { xp: 11 }, '11 نقطة خبرة'],
  [
    'dashboard.header.subtitle',
    { date: '2026-01-01', level: 3, xp: 2 },
    '2026-01-01 · المستوى 3 · نقطتا خبرة اليوم',
  ],
  [
    'dashboard.header.subtitle',
    { date: '2026-01-01', level: 3, xp: 11 },
    '2026-01-01 · المستوى 3 · 11 نقطة خبرة اليوم',
  ],
  ['notif.usedToday', { used: 0, cap: 10 }, 'استُخدم صفر إشعار من أصل 10 إشعارات للنظام اليوم.'],
  ['notif.usedToday', { used: 1, cap: 10 }, 'استُخدم إشعار واحد من أصل 10 إشعارات للنظام اليوم.'],
  ['notif.usedToday', { used: 2, cap: 10 }, 'استُخدم إشعارين من أصل 10 إشعارات للنظام اليوم.'],
  ['notif.usedToday', { used: 3, cap: 3 }, 'استُخدم 3 إشعارات من أصل 3 إشعارات للنظام اليوم.'],
  ['notif.dnd.1h', { hours: 1 }, 'ساعة واحدة'],
  ['notif.dnd.1h', { hours: 3 }, '3 ساعات'],
  ['notifications.snooze.1h', { hours: 1 }, 'بعد ساعة واحدة'],
  ['notifications.snooze.1h', { hours: 3 }, 'بعد 3 ساعات'],
  [
    'diagnostics.verify.union',
    { covered: 1, project: 10, missing: 0, peak: 5, box: '16 GB' },
    'غُطّي ملف واحد من 10 ملفات في المشروع، وبقي 0 خارج هذا الفحص بحكم التصميم. أعلى ذروة 5 ميغابايت على جهاز بسعة 16 GB.',
  ],
  [
    'diagnostics.verify.union',
    { covered: 2, project: 10, missing: 0, peak: 5, box: '16 GB' },
    'غُطّي ملفان من 10 ملفات في المشروع، وبقي 0 خارج هذا الفحص بحكم التصميم. أعلى ذروة 5 ميغابايت على جهاز بسعة 16 GB.',
  ],
  [
    'diagnostics.verify.union',
    { covered: 3, project: 10, missing: 1, peak: 5, box: '16 GB' },
    'غُطّي 3 ملفات من 10 ملفات في المشروع، وبقي 1 خارج هذا الفحص بحكم التصميم. أعلى ذروة 5 ميغابايت على جهاز بسعة 16 GB.',
  ],
  [
    'diagnostics.verify.union',
    { covered: 10, project: 11, missing: 1, peak: 5, box: '16 GB' },
    'غُطّي 10 ملفات من 11 ملفًا في المشروع، وبقي 1 خارج هذا الفحص بحكم التصميم. أعلى ذروة 5 ميغابايت على جهاز بسعة 16 GB.',
  ],
  [
    'diagnostics.links.confirm.body',
    { cards: 0, bullets: 0 },
    'يمسح هذا صفر مؤشر بطاقة وصفر مؤشر نقطة. تبقى الملاحظات والبطاقات، ويذهب المؤشر وحده، ولا يمكن التراجع.',
  ],
  [
    'diagnostics.links.confirm.body',
    { cards: 1, bullets: 2 },
    'يمسح هذا مؤشر بطاقة واحد ومؤشرَي نقطة. تبقى الملاحظات والبطاقات، ويذهب المؤشر وحده، ولا يمكن التراجع.',
  ],
  [
    'diagnostics.links.confirm.body',
    { cards: 3, bullets: 5 },
    'يمسح هذا 3 مؤشرات بطاقة و5 مؤشرات نقطة. تبقى الملاحظات والبطاقات، ويذهب المؤشر وحده، ولا يمكن التراجع.',
  ],
  [
    'diagnostics.links.confirm.body',
    { cards: 11, bullets: 11 },
    'يمسح هذا 11 مؤشر بطاقة و11 مؤشر نقطة. تبقى الملاحظات والبطاقات، ويذهب المؤشر وحده، ولا يمكن التراجع.',
  ],
]

describe('the l3 counted nouns', () => {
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
          {
            days: n,
            seconds: n,
            done: n,
            goal: n,
            hours: n,
            weights: n,
            min: n,
            current: 5,
            xp: n,
            used: n,
            cap: n,
            covered: n,
            project: n,
            missing: 0,
            peak: 5,
            box: '16 GB',
            cards: n,
            bullets: n,
            date: '2026-01-01',
            level: 3,
            suffix: '',
          },
          { isolate: false },
        ),
      )
      expect(new Set(forms).size, key).toBe(4)
    }
  })

  it('keeps the English side interpolating', () => {
    for (const [key, params] of [
      ['rooms.guild.memberXp', { xp: 11 }],
      ['notif.usedToday', { used: 3, cap: 10 }],
      ['dash.stat.best', { days: 12 }],
    ] as const) {
      expectEnglishCopy(key, params)
    }
  })

  it('still isolates an interpolated value when the caller asks for it', () => {
    expect(createTranslator('ar').t('rooms.guild.memberXp', { xp: 3 })).toBe(
      '\u20683\u2069 نقاط خبرة',
    )
  })
})
