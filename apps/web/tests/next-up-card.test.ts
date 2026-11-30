import { describe, expect, it } from 'vitest'
import { buildAgenda, createTranslator } from '@learning-hub/core'
import {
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
})
