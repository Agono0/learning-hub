/**
 * GET /api/curriculum/courses/:id/outline — the syllabus the course page shows, its counts and its
 * structural checks. The database and the session are mocked; nothing here reads a real learner.
 * Run from apps/web: `npx vitest run tests/course-outline-api.test.ts`.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from './support/copy'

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
          estMinutes: 5,
          exercises: 3,
          locked: false,
        },
        {
          id: 2,
          title: 'Setup',
          type: 'lesson',
          objective: null,
          estMinutes: 10,
          exercises: 0,
          locked: true,
        },
      ],
    },
  ],
}

let courseOverview: unknown = overview
let refusal: Error | null = null

// The route reads `getCourseOverview` from the repo module, not the barrel, so the mock has to be on
// the module it actually imports: mocking `@learning-hub/db` left the real lookup in place and every
// case answered 404 for a course the fixture had defined.
vi.mock('@learning-hub/db/repos/learning', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@learning-hub/db/repos/learning')>()
  return { ...actual, getCourseOverview: () => courseOverview }
})

vi.mock('@/lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth')>()
  return {
    ...actual,
    requirePrincipal: () => {
      if (refusal) throw refusal
      return { kind: 'session', userId: 1, workspaceId: null, role: 'member' }
    },
  }
})

beforeEach(() => {
  courseOverview = overview
  refusal = null
})

async function call(url: string, id = '7') {
  const { GET } = await import('../src/server/handlers/curriculum/courses/[id]/outline/route')
  return GET(new Request(url), { params: Promise.resolve({ id }) } as never)
}

describe('GET course outline', () => {
  it('returns the outline with counts summed from the lessons', async () => {
    const res = await call('http://localhost/api/curriculum/courses/7/outline')
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      outline: { lessonCount: number; cardCount: number; estMinutes: number }
      findings: { code: string }[]
    }
    expect(body.outline.lessonCount).toBe(2)
    expect(body.outline.cardCount).toBe(3)
    expect(body.outline.estMinutes).toBe(15)
    const codes = body.findings.map((f) => f.code)
    expect(codes).toContain('lesson_without_cards')
    expect(codes).toContain('lesson_without_objective')
  })

  it('passes the locked flag through instead of deciding access', async () => {
    const res = await call('http://localhost/api/curriculum/courses/7/outline')
    const body = (await res.json()) as {
      outline: { modules: { lessons: { locked: boolean }[] }[] }
    }
    expect(body.outline.modules[0]!.lessons.map((l) => l.locked)).toEqual([false, true])
  })

  it('returns 404 for a course that does not exist', async () => {
    courseOverview = null
    const res = await call('http://localhost/api/curriculum/courses/99/outline', '99')
    expect(res.status).toBe(404)
  })

  it('reports progress and load statistics from the lesson statuses', async () => {
    const res = await call('http://localhost/api/curriculum/courses/7/outline')
    const body = (await res.json()) as {
      progress: { percent: number | null; lessons: number; nextLesson: { title: string } | null }
      stats: { cardsPerLesson: number | null; lessonsOverThreshold: { count: number } }
    }
    expect(body.progress.lessons).toBe(2)
    expect(body.progress.percent).toBe(0)
    expect(body.progress.nextLesson?.title).toBe('Welcome')
    expect(body.stats.cardsPerLesson).toBe(1.5)
    expect(body.stats.lessonsOverThreshold.count).toBe(0)
  })

  it('serves the same outline as a Markdown download', async () => {
    const res = await call('http://localhost/api/curriculum/courses/7/outline?format=markdown')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/markdown')
    expect(res.headers.get('content-disposition')).toContain('course-7-outline.md')
    const text = await res.text()
    expect(text).toContain('# Bridge basics')
    expect(text).toContain(
      `${copy('l9.outline.summary', { modules: 1, lessons: 2, cards: 3, minutes: 15 })}.`,
    )
    expect(text).toContain('## Outline checks')
  })

  it('serves a standalone printable syllabus as HTML', async () => {
    const res = await call('http://localhost/api/curriculum/courses/7/outline?format=html')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/html')
    expect(res.headers.get('content-disposition')).toContain('course-7-syllabus.html')
    const html = await res.text()
    expect(html.startsWith('<!doctype html>')).toBe(true)
    expect(html).toContain('<title>Bridge basics</title>')
  })

  it('serves the outline and its findings as CSV', async () => {
    const res = await call('http://localhost/api/curriculum/courses/7/outline?format=csv')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/csv')
    const csv = await res.text()
    expect(csv).toContain(
      'module_position,module,lesson_position,lesson,cards,minutes,locked,status',
    )
    expect(csv).toContain('severity,code,module_id,lesson_id,message')
  })

  it('refuses when the session does not resolve to a principal', async () => {
    const { ApiError } = await import('../src/lib/api')
    refusal = new ApiError(401, 'Sign in first', undefined, 'unauthenticated')
    const res = await call('http://localhost/api/curriculum/courses/7/outline')
    expect(res.status).toBe(401)
  })

  it('serves the outline as plain text a message or terminal can take', async () => {
    const res = await call('http://localhost/api/curriculum/courses/7/outline?format=text')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/plain')
    expect(res.headers.get('content-disposition')).toContain('course-7-outline.txt')
    const text = await res.text()
    expect(text.split('\n')[0]).toBe('Bridge basics')
    expect(text).toMatch(/1 module, 2 lessons/)
    expect(text).not.toContain('<')
  })
})
