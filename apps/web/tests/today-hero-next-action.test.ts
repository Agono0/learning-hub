import { describe, expect, it } from 'vitest'
import { buildAgenda } from '@learning-hub/core'
import { nextAction } from '../src/components/dashboard/TodayHero'
import type { DashboardData } from '../src/server/handlers/dashboard/route'
import { OwnerRequest as Request } from './helpers/principal'

function fixture(over: Partial<DashboardData>): DashboardData {
  return {
    dueCount: 0,
    streak: { current: 0, best: 0, freezes: 0, weekendAmulet: false, lastActiveDate: null },
    xpTotal: 0,
    xpToday: 0,
    quote: null,
    quest: null,
    freshStart: false,
    dateKey: '2026-11-29',
    openLoops: [],
    agenda: [],
    notifications: [],
    focusMinutesToday: 0,
    reviewsToday: 0,
    reviewTarget: 20,
    runningFocus: null,
    ...over,
  }
}

const agendaBase = {
  inProgressLessons: [],
  focusMinutesToday: 25,
  focusTargetMinutes: 25,
  quest: null,
  journalDoneToday: true,
}

describe('nextAction (Today hero)', () => {
  it('leads with an exam inside its window, ahead of due cards', () => {
    const agenda = buildAgenda({
      ...agendaBase,
      dueCount: 5,
      exams: [{ title: 'Physics final', daysLeft: 3 }],
    })
    const a = nextAction(fixture({ dueCount: 5, agenda }))
    expect(a.kind).toBe('agenda')
    expect(a.title).toBe('Physics final')
    expect(a.cta).toBe('Open')
  })

  it('leads with review when the exam sits outside the window', () => {
    const agenda = buildAgenda({
      ...agendaBase,
      dueCount: 5,
      exams: [{ title: 'Physics final', daysLeft: 20 }],
    })
    const a = nextAction(fixture({ dueCount: 5, agenda }))
    expect(a.kind).toBe('review')
    expect(a.cta).toBe('Review 5 cards')
    expect(a.href).toBe('/review')
  })

  it('falls back to the first open loop when the agenda is empty', () => {
    const a = nextAction(
      fixture({
        openLoops: [
          {
            kind: 'lesson',
            href: '/courses/lesson?id=7',
            title: 'Eigenvalues',
            context: 'Linear Algebra',
            at: '2026-11-28T10:00:00.000Z',
          },
        ],
      }),
    )
    expect(a.kind).toBe('loop')
    expect(a.title).toBe('Eigenvalues')
    expect(a.cta).toBe('Pick it back up')
  })

  it('offers the calm default when nothing is pending', () => {
    const a = nextAction(fixture({}))
    expect(a.kind).toBe('start')
    expect(a.cta).toBe('Start Daily Loop')
  })
})
