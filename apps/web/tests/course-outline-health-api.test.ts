/**
 * GET /api/curriculum/outlines/health — every course's outline checked and ranked worst first.
 * Database and session are mocked. Run from apps/web.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const courseA = {
  course: { id: 1, title: 'Clean' },
  modules: [
    {
      id: 10,
      title: 'M',
      lessons: [
        {
          id: 1,
          title: 'L',
          type: 'lesson',
          objective: 'x',
          estMinutes: 10,
          exercises: 2,
          locked: false,
          status: 'not_started',
        },
      ],
    },
  ],
}

const courseB = { course: { id: 2, title: 'No modules' }, modules: [] }

let courses = [
  { id: 1, title: 'Clean' },
  { id: 2, title: 'No modules' },
]
let overviews: Record<number, unknown> = { 1: courseA, 2: courseB }

// The route reads both helpers from the repo module, not the barrel, so the mock sits on the module it
// actually imports: mocking `@learning-hub/db` left the real lookups in place, the report checked no
// courses at all, and the counts came back 0.
vi.mock('@learning-hub/db/repos/learning', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@learning-hub/db/repos/learning')>()
  return {
    ...actual,
    listCourses: () => courses,
    getCourseOverview: (id: number) => overviews[id] ?? null,
  }
})

vi.mock('@/lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth')>()
  return {
    ...actual,
    requirePrincipal: () => ({ kind: 'session', userId: 1, workspaceId: null, role: 'member' }),
  }
})

beforeEach(() => {
  courses = [
    { id: 1, title: 'Clean' },
    { id: 2, title: 'No modules' },
  ]
  overviews = { 1: courseA, 2: courseB }
})

async function call() {
  const { GET } = await import('../src/server/handlers/curriculum/outlines/health/route')
  return GET(new Request('http://localhost/api/curriculum/outlines/health'))
}

describe('GET outlines health', () => {
  it('checks every course and ranks the one with no syllabus first', async () => {
    const res = await call()
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      checked: number
      health: {
        courses: number
        lessons: number
        coursesWithBlocking: number
        rows: { courseId: number; blocking: number }[]
      }
    }
    expect(body.checked).toBe(2)
    expect(body.health.courses).toBe(2)
    expect(body.health.lessons).toBe(1)
    expect(body.health.coursesWithBlocking).toBe(1)
    expect(body.health.rows[0]!.courseId).toBe(2)
    expect(body.health.rows[0]!.blocking).toBe(1)
  })

  it('skips a course whose overview is missing instead of failing the whole report', async () => {
    overviews = { 1: courseA }
    const res = await call()
    const body = (await res.json()) as { checked: number }
    expect(body.checked).toBe(1)
  })

  it('answers an empty catalog with zeros', async () => {
    courses = []
    overviews = {}
    const res = await call()
    const body = (await res.json()) as { checked: number; health: { courses: number } }
    expect(body.checked).toBe(0)
    expect(body.health.courses).toBe(0)
  })
})
