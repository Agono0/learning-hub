import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { expectEnglishCopy } from './support/english-copy'

/**
 * The eight counted nouns the s4-english-leftovers classification left on the list (PR #6889).
 *
 * Four of them carry two counts in one sentence (`{leaks} … في {sessions}`, `{entries} … من {files}`,
 * `{rows} … في {tables}`), so both numbers select. The two backup-merge strings used to be a count plus
 * an adjective standing in for a noun ("+5 new, 3 updated"), which cannot inflect at all; they name the
 * noun now, in the word the neighbouring backup strings already use.
 *
 * Isolation is off here for the same reason as in the l3 test: the bidi wrapper has its own cases and
 * would only bury the Arabic being checked.
 */
const ar = (key: string, params: Record<string, string | number>) =>
  createTranslator('ar').t(key, params, { isolate: false })

type Case = [key: string, params: Record<string, string | number>, expected: string]

const cases: Case[] = [
  [
    's4.el.analytics.leaks.cell',
    { date: '2026-01-01', leaks: 1, sessions: 3 },
    '⁨2026-01-01⁩: تسريبة واحدة في 3 جلسات',
  ],
  [
    's4.el.analytics.leaks.cell',
    { date: '2026-01-01', leaks: 2, sessions: 2 },
    '⁨2026-01-01⁩: تسريبتان في جلستين',
  ],
  [
    's4.el.analytics.leaks.cell',
    { date: '2026-01-01', leaks: 3, sessions: 5 },
    '⁨2026-01-01⁩: 3 تسريبات في 5 جلسات',
  ],
  [
    's4.el.analytics.leaks.cell',
    { date: '2026-01-01', leaks: 11, sessions: 11 },
    '⁨2026-01-01⁩: 11 تسريبة في 11 جلسة',
  ],
  [
    's4.el.platformServer.delivery.policy.value',
    { attempts: 1, baseMs: 500, maxMs: 8000 },
    'محاولة واحدة، أساس 500 م.ث، سقف 8000 م.ث',
  ],
  [
    's4.el.platformServer.delivery.policy.value',
    { attempts: 2, baseMs: 500, maxMs: 8000 },
    'محاولتان، أساس 500 م.ث، سقف 8000 م.ث',
  ],
  [
    's4.el.platformServer.delivery.policy.value',
    { attempts: 3, baseMs: 500, maxMs: 8000 },
    '3 محاولات، أساس 500 م.ث، سقف 8000 م.ث',
  ],
  [
    's4.el.platformServer.delivery.policy.value',
    { attempts: 11, baseMs: 500, maxMs: 8000 },
    '11 محاولة، أساس 500 م.ث، سقف 8000 م.ث',
  ],
  [
    's4.el.probe.route.table.value',
    { entries: 1, files: 10, dynamic: 0 },
    'مدخل واحد من 10 ملفات مسارات، 0 منها ديناميكية',
  ],
  [
    's4.el.probe.route.table.value',
    { entries: 2, files: 2, dynamic: 0 },
    'مدخلان من ملفَي مسارات، 0 منها ديناميكية',
  ],
  [
    's4.el.probe.route.table.value',
    { entries: 3, files: 5, dynamic: 1 },
    '3 مدخلات من 5 ملفات مسارات، 1 منها ديناميكية',
  ],
  [
    's4.el.probe.route.table.value',
    { entries: 11, files: 11, dynamic: 2 },
    '11 مدخلًا من 11 ملف مسارات، 2 منها ديناميكية',
  ],
  ['s4.el.backup.restore.done', { rows: 1, tables: 1 }, 'استُعيدت النسخة — صف واحد في جدول واحد'],
  ['s4.el.backup.restore.done', { rows: 2, tables: 3 }, 'استُعيدت النسخة — صفان في 3 جداول'],
  ['s4.el.backup.restore.done', { rows: 3, tables: 11 }, 'استُعيدت النسخة — 3 صفوف في 11 جدولًا'],
  [
    's4.el.backup.dialog.plain.post',
    { tables: 1 },
    ' صفًّا في جدول واحد (غير متحقق منها). افحصها قبل اختيار طريقة تطبيقها.',
  ],
  [
    's4.el.backup.dialog.plain.post',
    { tables: 2 },
    ' صفًّا في جدولين (غير متحقق منها). افحصها قبل اختيار طريقة تطبيقها.',
  ],
  [
    's4.el.backup.dialog.plain.post',
    { tables: 3 },
    ' صفًّا في 3 جداول (غير متحقق منها). افحصها قبل اختيار طريقة تطبيقها.',
  ],
  [
    's4.el.backup.feedback.mergeSummary',
    { inserted: 1, updated: 0, rescheduledSuffix: '' },
    'دُمج +صف جديد واحد، صفر صف محدَّث',
  ],
  [
    's4.el.backup.feedback.mergeSummary',
    { inserted: 2, updated: 3, rescheduledSuffix: '' },
    'دُمج +صفين جديدين، 3 صفوف محدَّثة',
  ],
  [
    's4.el.backup.feedback.mergeSummary',
    { inserted: 11, updated: 11, rescheduledSuffix: '' },
    'دُمج +11 صفًا جديدًا، 11 صفًا محدَّثًا',
  ],
  [
    's4.el.backup.restore.mergeDone',
    { inserted: 1, updated: 2, rescheduledSuffix: '' },
    'اكتمل الدمج الذكي — +صف مُدرج واحد، صفين محدَّثين',
  ],
  [
    's4.el.backup.restore.mergeDone',
    { inserted: 3, updated: 5, rescheduledSuffix: '' },
    'اكتمل الدمج الذكي — +3 صفوف مُدرجة، 5 صفوف محدَّثة',
  ],
  [
    's4.el.sync.conflicts.both',
    { incoming: 1, local: 1 },
    'أخذت نسخة واحدة الجهاز الآخر، وأبقت نسخة واحدة هذا الجهاز',
  ],
  [
    's4.el.sync.conflicts.both',
    { incoming: 2, local: 3 },
    'أخذت نسختان الجهاز الآخر، وأبقت 3 نسخ هذا الجهاز',
  ],
  [
    's4.el.sync.conflicts.both',
    { incoming: 11, local: 11 },
    'أخذت 11 نسخة الجهاز الآخر، وأبقت 11 نسخة هذا الجهاز',
  ],
]

describe('the s4 counted nouns', () => {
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
            date: '2026-01-01',
            leaks: n,
            sessions: n,
            attempts: n,
            baseMs: 500,
            maxMs: 8000,
            entries: n,
            files: n,
            dynamic: 0,
            rows: n,
            tables: n,
            inserted: n,
            updated: n,
            incoming: n,
            local: n,
            rescheduledSuffix: '',
          },
          { isolate: false },
        ),
      )
      expect(new Set(forms).size, key).toBe(4)
    }
  })

  it('keeps the English side interpolating', () => {
    for (const [key, params] of [
      ['s4.el.backup.restore.done', { rows: 3, tables: 2 }],
      ['s4.el.sync.conflicts.both', { incoming: 1, local: 2 }],
    ] as const) {
      expectEnglishCopy(key, params)
    }
  })
})
