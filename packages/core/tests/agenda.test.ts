import { describe, expect, it } from 'vitest'
import {
  AGENDA_EXAM_WINDOW_DAYS,
  FOCUS_TARGET_MINUTES,
  buildAgenda,
  examDaysLeft,
  questAgendaLabel,
  type AgendaInput,
} from '../src/agenda'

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
