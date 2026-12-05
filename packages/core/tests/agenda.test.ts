import { describe, expect, it } from 'vitest'
import {
  AGENDA_EXAM_WINDOW_DAYS,
  AGENDA_HREFS,
  FOCUS_TARGET_MINUTES,
  buildAgenda,
  examDaysLeft,
  guardSection,
  isSkippableAgendaKind,
  lessonHref,
  questAgendaLabel,
  type AgendaInput,
} from '../src/agenda'
import { buildNotifications } from '../src/notifications'
import { parseDayKey } from '../src/time-prefs/zone'
import { createTranslator } from '../src/i18n/index'

/** The catalog wraps every interpolated value in FSI/PDI for Arabic (src/i18n/isolate.ts); these cases assert the wrapped form. */
const iso = (value: string | number) => `\u2068${value}\u2069`

const base: AgendaInput = {
  dueCount: 0,
  exams: [],
  inProgressLessons: [],
  focusMinutesToday: 0,
  focusTargetMinutes: FOCUS_TARGET_MINUTES,
  quest: null,
  journalDoneToday: false,
}

describe('buildAgenda', () => {
  it('empty input produces an empty agenda (no fake items)', () => {
    expect(
      buildAgenda({ ...base, focusMinutesToday: FOCUS_TARGET_MINUTES, journalDoneToday: true }),
    ).toEqual([])
  })

  it('orders exams before reviews before lessons before the loop', () => {
    const items = buildAgenda({
      ...base,
      dueCount: 12,
      exams: [{ title: 'Linear algebra final', daysLeft: 5 }],
      inProgressLessons: [{ lessonId: 7, title: 'Eigenvalues', courseTitle: 'Linear Algebra' }],
      quest: { title: 'Answer 20 cards', completed: false },
      journalDoneToday: false,
    })
    expect(items.map((i) => i.kind)).toEqual([
      'exam',
      'review',
      'lesson',
      'focus',
      'quest',
      'journal',
    ])
    expect(items[0]).toMatchObject({ title: 'Linear algebra final', detail: 'in 5 day(s)' })
    expect(items[1]).toMatchObject({ title: 'Review 12 due cards', href: '/review' })
    expect(items[2]).toMatchObject({ href: '/courses/lesson?id=7' })
  })

  it('skips completed quests, journaled days and satisfied focus', () => {
    const items = buildAgenda({
      ...base,
      focusMinutesToday: 25,
      quest: { title: 'Done quest', completed: true },
      journalDoneToday: true,
    })
    expect(items).toEqual([])
  })

  it('caps the Zeigarnik lessons at two and omits past exams', () => {
    const items = buildAgenda({
      ...base,
      exams: [
        { title: 'past', daysLeft: -1 },
        { title: 'future', daysLeft: 2 },
      ],
      inProgressLessons: [
        { lessonId: 1, title: 'A', courseTitle: 'C' },
        { lessonId: 2, title: 'B', courseTitle: 'C' },
        { lessonId: 3, title: 'D', courseTitle: 'C' },
      ],
    })
    expect(items.filter((i) => i.kind === 'exam').map((i) => i.title)).toEqual(['future'])
    expect(items.filter((i) => i.kind === 'lesson')).toHaveLength(2)
  })

  it('singularizes one due card', () => {
    const items = buildAgenda({ ...base, dueCount: 1 })
    expect(items[0]!.title).toBe('Review 1 due card')
  })

  it('ranks an exam inside the window before review', () => {
    const items = buildAgenda({ ...base, dueCount: 3, exams: [{ title: 'E', daysLeft: 7 }] })
    expect(items.map((i) => i.kind).slice(0, 2)).toEqual(['exam', 'review'])
  })

  it('ranks an exam outside the window after review, and honors a custom window', () => {
    const items = buildAgenda({ ...base, dueCount: 3, exams: [{ title: 'E', daysLeft: 8 }] })
    expect(items.map((i) => i.kind).slice(0, 2)).toEqual(['review', 'exam'])
    const wide = buildAgenda({
      ...base,
      dueCount: 3,
      exams: [{ title: 'E', daysLeft: 8 }],
      windowDays: 10,
    })
    expect(wide.map((i) => i.kind).slice(0, 2)).toEqual(['exam', 'review'])
  })

  it('says today for an exam happening today', () => {
    const items = buildAgenda({ ...base, exams: [{ title: 'E', daysLeft: 0 }] })
    expect(items[0]).toMatchObject({ kind: 'exam', detail: 'today' })
  })

  it('defaults the exam window to 7 days', () => {
    expect(AGENDA_EXAM_WINDOW_DAYS).toBe(7)
  })

  it('titles an unlabeled quest row just Daily quest', () => {
    const items = buildAgenda({ ...base, quest: { title: '', completed: false } })
    expect(items.find((i) => i.kind === 'quest')?.title).toBe('Daily quest')
  })
})

describe('examDaysLeft', () => {
  it('counts whole calendar days between day keys', () => {
    expect(examDaysLeft('2026-11-29', '2026-11-29')).toBe(0)
    expect(examDaysLeft('2026-12-02', '2026-11-29')).toBe(3)
    expect(examDaysLeft('2026-03-01', '2026-02-28')).toBe(1)
  })

  it('returns NaN for invalid input', () => {
    expect(examDaysLeft('bad', '2026-11-29')).toBeNaN()
  })

  it('rejects a day that does not exist instead of rolling into the next month', () => {
    // 2026-02-31 used to become 3 March through Date.UTC, so a typo produced a real countdown.
    expect(examDaysLeft('2026-02-31', '2026-02-01')).toBeNaN()
    expect(examDaysLeft('2026-02-29', '2026-02-01')).toBeNaN()
    expect(examDaysLeft('2026-02-01', '2026-02-31')).toBeNaN()
  })

  it('keeps a real leap day', () => {
    expect(examDaysLeft('2028-02-29', '2028-02-28')).toBe(1)
  })

  it('agrees with the platform day key parser', () => {
    const keys = ['2026-01-01', '2026-02-28', '2026-12-31', '2026-02-31', '2026-13-01', 'bad']
    for (const key of keys) {
      const platform = parseDayKey(key)
      const here = examDaysLeft(key, key)
      expect(Number.isNaN(here)).toBe(platform === null)
    }
  })
})

describe('questAgendaLabel', () => {
  it('returns the first unfinished label', () => {
    expect(
      questAgendaLabel([
        { label: 'A', done: true },
        { label: 'B', done: false },
      ]),
    ).toBe('B')
  })

  it('returns empty for no items or all done', () => {
    expect(questAgendaLabel([])).toBe('')
    expect(questAgendaLabel([{ label: 'A', done: true }])).toBe('')
  })
})

describe('skippedKinds (AGD-114)', () => {
  const full: AgendaInput = {
    ...base,
    dueCount: 3,
    exams: [{ title: 'Final', daysLeft: 2 }],
    inProgressLessons: [{ lessonId: 7, title: 'Eigenvalues', courseTitle: 'LA' }],
    quest: { title: 'Answer 20 cards', completed: false },
  }

  it('hides skipped soft rows and promotes the next one', () => {
    const kinds = buildAgenda({ ...full, skippedKinds: ['journal', 'quest'] }).map((i) => i.kind)
    expect(kinds).toEqual(['exam', 'review', 'lesson', 'focus'])
  })

  it('never hides an exam or a due-card row', () => {
    const kinds = buildAgenda({ ...full, skippedKinds: ['exam', 'review', 'nonsense'] }).map(
      (i) => i.kind,
    )
    expect(kinds).toContain('exam')
    expect(kinds).toContain('review')
    expect(isSkippableAgendaKind('review')).toBe(false)
    expect(isSkippableAgendaKind('journal')).toBe(true)
  })

  it('leaves the list alone when nothing is skipped', () => {
    expect(buildAgenda({ ...full, skippedKinds: [] })).toEqual(buildAgenda(full))
  })
})

describe('agenda and notification links agree (AGD-102)', () => {
  it('sends the same fact to the same place from both lists', () => {
    const agenda = buildAgenda({
      ...base,
      dueCount: 2,
      exams: [{ title: 'Final', daysLeft: 1 }],
      inProgressLessons: [{ lessonId: 9, title: 'L', courseTitle: 'C' }],
    })
    const notes = buildNotifications({
      dueCount: 2,
      exams: [{ title: 'Final', daysLeft: 1 }],
      streak: { current: 0, lastActiveDate: null },
      today: '2026-11-29',
      openLessons: [{ lessonId: 9, title: 'L' }],
    })
    const agendaHref = (k: string) => agenda.find((i) => i.kind === k)?.href
    expect(notes.find((n) => n.id.startsWith('exam:'))?.href).toBe(agendaHref('exam'))
    expect(notes.find((n) => n.id === 'due')?.href).toBe(agendaHref('review'))
    expect(notes.find((n) => n.id.startsWith('lesson:'))?.href).toBe(agendaHref('lesson'))
    expect(agendaHref('exam')).toBe(AGENDA_HREFS.exam)
    expect(agendaHref('lesson')).toBe(lessonHref(9))
  })
})

describe('row message keys (AGD-115)', () => {
  const rows = buildAgenda({
    ...base,
    dueCount: 12,
    exams: [{ title: 'Final', daysLeft: 3 }],
    inProgressLessons: [{ lessonId: 1, title: 'درس', courseTitle: 'دورة' }],
    focusMinutesToday: 10,
    quest: { title: 'Answer 20', completed: false },
  })

  it('keeps the English title and detail and adds a key to every row', () => {
    for (const r of rows) expect(r.titleKey).toMatch(/^agenda\.row\./)
    expect(rows.find((r) => r.kind === 'review')?.title).toBe('Review 12 due cards')
  })

  it('resolves every key in English and Arabic with the right plural', () => {
    const en = createTranslator('en')
    const ar = createTranslator('ar')
    for (const r of rows) {
      expect(en.has(r.titleKey), r.titleKey).toBe(true)
      expect(ar.has(r.titleKey), r.titleKey).toBe(true)
      if (r.detailKey) {
        expect(en.has(r.detailKey)).toBe(true)
        expect(ar.has(r.detailKey)).toBe(true)
      }
    }
    const review = rows.find((r) => r.kind === 'review')!
    expect(en.t(review.titleKey, review.titleParams)).toBe('Review 12 due cards')
    const one = buildAgenda({ ...base, dueCount: 1 })[0]!
    expect(en.t(one.titleKey, one.titleParams)).toBe('Review 1 due card')
    const two = buildAgenda({ ...base, dueCount: 2 })[0]!
    expect(ar.t(two.titleKey, two.titleParams)).toContain('بطاقتين')
    const exam = rows.find((r) => r.kind === 'exam')!
    expect(en.t(exam.detailKey!, exam.detailParams)).toBe('in 3 days')
    const lesson = rows.find((r) => r.kind === 'lesson')!
    expect(ar.t(lesson.titleKey, lesson.titleParams)).toBe(`تابع: ${iso('درس')}`)
  })
})

describe('guardSection (AGD-113)', () => {
  it('returns the value, or the fallback and the section name on failure', async () => {
    const failures: string[] = []
    expect(await guardSection('a', () => 5, 0, failures)).toBe(5)
    expect(
      await guardSection(
        'b',
        () => {
          throw new Error('boom')
        },
        7,
        failures,
      ),
    ).toBe(7)
    expect(await guardSection('c', async () => Promise.reject(new Error('x')), 'z', failures)).toBe(
      'z',
    )
    expect(failures).toEqual(['b', 'c'])
  })
})
