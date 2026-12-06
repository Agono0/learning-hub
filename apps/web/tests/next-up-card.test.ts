import { describe, expect, it } from 'vitest'
import { buildAgenda } from '@learning-hub/core/agenda'
import { createTranslator } from '@learning-hub/core/i18n'
import {
  agendaMoreCount,
  greetingFor,
  greetingKey,
  rowDetail,
  rowTitle,
} from '../src/components/dashboard/NextUpCard'

const base = {
  dueCount: 0,
  exams: [],
  inProgressLessons: [],
  focusMinutesToday: 25,
  focusTargetMinutes: 25,
  quest: null,
  journalDoneToday: true,
}

describe('NextUpCard helpers', () => {
  it('uses the same greeting thresholds as the English greeting', () => {
    const keys: Record<string, string> = {
      'Still up': 'agenda.card.greeting.late',
      'Good morning': 'agenda.card.greeting.morning',
      'Good afternoon': 'agenda.card.greeting.afternoon',
      'Good evening': 'agenda.card.greeting.evening',
    }
    for (let h = 0; h < 24; h++) expect(greetingKey(h)).toBe(keys[greetingFor(h)])
  })

  it('translates row title and detail, and falls back to English on an old payload', () => {
    const [exam] = buildAgenda({ ...base, exams: [{ title: 'Final', daysLeft: 1 }] })
    const en = createTranslator('en').t
    const ar = createTranslator('ar').t
    expect(rowTitle(en, exam!)).toBe('Final')
    expect(rowDetail(en, exam!)).toBe('in 1 day')
    expect(rowDetail(ar, exam!)).toContain('يوم')
    const old = { kind: 'review', priority: 1, title: 'Review 3 due cards', href: '/review' }
    expect(rowTitle(en, old as never)).toBe('Review 3 due cards')
    expect(rowDetail(en, old as never)).toBeUndefined()
  })

  it('counts the rows after the first, never below zero (AGD-111)', () => {
    expect(agendaMoreCount([])).toBe(0)
    const one = buildAgenda({ ...base, dueCount: 2 })
    expect(one).toHaveLength(1)
    expect(agendaMoreCount(one)).toBe(0)
    const full = buildAgenda({
      ...base,
      dueCount: 4,
      exams: [
        { title: 'A', daysLeft: 1 },
        { title: 'B', daysLeft: 2 },
      ],
      inProgressLessons: [
        { lessonId: 1, title: 'L1', courseTitle: 'C' },
        { lessonId: 2, title: 'L2', courseTitle: 'C' },
      ],
      focusMinutesToday: 0,
      quest: { title: 'Answer 20 cards', completed: false },
      journalDoneToday: false,
    })
    expect(full).toHaveLength(8)
    expect(agendaMoreCount(full)).toBe(7)
  })

  it('leaves the row cap to the caller: ten exams give ten exam rows (AGD-111)', () => {
    const exams = Array.from({ length: 10 }, (_, i) => ({ title: `Exam ${i}`, daysLeft: i + 1 }))
    const rows = buildAgenda({ ...base, exams })
    expect(rows.filter((r) => r.kind === 'exam')).toHaveLength(10)
  })
})
