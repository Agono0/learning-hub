/**
 * GET /api/curriculum/courses/:id/outline/plan — the study plan as an iCalendar feed. The start
 * date is required, because nothing here reads the clock. Database and session are mocked.
 * Run from apps/web.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const overview = {
  course: { id: 7, title: 'Bridge basics' },
  modules: [
    {
      id: 10,
      title: 'Foundations',
      lessons: [
        {
          id: 1,
          title: 'Welcome',
          type: 'lesson',
          objective: 'Say what it is',
          estMinutes: 20,
          exercises: 3,
          locked: false,
        },
        {
          id: 2,
          title: 'Setup',
          type: 'lesson',
          objective: 'Install it',
          estMinutes: 25,
          exercises: 4,
          locked: false,
        },
      ],
    },
  ],
}

let courseOverview: unknown = overview

vi.mock('@learning-hub/db/repos/learning', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@learning-hub/db/repos/learning')>()
  return { ...actual, getCourseOverview: () => courseOverview }
})

// The route spends the plan from the unit the learner was placed at; nothing here is placed.
vi.mock('@learning-hub/db/repos/placement', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@learning-hub/db/repos/placement')>()
  return { ...actual, latestPlacement: () => null }
})

vi.mock('@/lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth')>()
  return {
    ...actual,
    requirePrincipal: () => ({
      kind: 'session',
      userId: 1,
      actorId: 'actor-1',
      workspaceId: null,
      role: 'member',
      isOwner: true,
    }),
  }
})

beforeEach(() => {
  courseOverview = overview
})

async function call(query: string, id = '7') {
  const { GET } = await import('../src/server/handlers/curriculum/courses/[id]/outline/plan/route')
  return GET(new Request(`http://localhost/api/curriculum/courses/7/outline/plan${query}`), {
    params: Promise.resolve({ id }),
  } as never)
}

describe('GET course study plan as a calendar', () => {
  it('returns one event per lesson with the start date it was given', async () => {
    const res = await call('?minutesPerWeek=60&start=2026-01-04')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/calendar')
    expect(res.headers.get('content-disposition')).toContain('course-7-plan.ics')
    const ics = await res.text()
    expect(ics.startsWith('BEGIN:VCALENDAR')).toBe(true)
    expect(ics.split('\r\n').filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(2)
    expect(ics).toContain('DTSTART:20260104T090000')
    expect(ics).toContain('SUMMARY:Welcome (Bridge basics)')
  })

  it('rejects a missing start date instead of assuming today', async () => {
    const res = await call('?minutesPerWeek=60')
    expect(res.status).toBe(400)
  })

  it('rejects a start date that is not YYYY-MM-DD', async () => {
    const res = await call('?minutesPerWeek=60&start=04%2F01%2F2026')
    expect(res.status).toBe(400)
  })

  it('returns 404 for a course that does not exist', async () => {
    courseOverview = null
    const res = await call('?minutesPerWeek=60&start=2026-01-04', '99')
    expect(res.status).toBe(404)
  })

  it('returns the plan as a spreadsheet, one row per lesson, with no start date needed', async () => {
    const res = await call('?minutesPerWeek=30&format=csv')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/csv')
    expect(res.headers.get('content-disposition')).toContain('course-7-plan.csv')
    const lines = (await res.text()).trim().split('\r\n')
    expect(lines[0]).toBe('week,week_minutes,lesson,module,minutes')
    expect(lines.length).toBe(3)
    expect(lines[1]).toContain('Welcome,Foundations,20')
    expect(lines[2]).toContain('Setup,Foundations,25')
  })

  it('still refuses a spreadsheet request with a minutesPerWeek out of range', async () => {
    const res = await call('?minutesPerWeek=-5&format=csv')
    expect(res.status).toBe(400)
  })
})
