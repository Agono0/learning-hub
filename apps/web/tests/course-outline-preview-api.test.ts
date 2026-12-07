/**
 * POST /api/curriculum/courses/:id/outline/preview — reads an edited syllabus and says what it
 * would change. It must never write: the response carries `applies: false`. Database and session
 * are mocked. Run from apps/web.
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
          estMinutes: 5,
          exercises: 3,
          locked: false,
        },
      ],
    },
  ],
}

let courseOverview: unknown = overview
let refusal: Error | null = null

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
      return {
        kind: 'session',
        userId: 1,
        actorId: 'actor-1',
        workspaceId: null,
        role: 'member',
        isOwner: true,
      }
    },
  }
})

beforeEach(() => {
  courseOverview = overview
  refusal = null
})

async function call(markdown: string, id = '7') {
  const { POST } =
    await import('../src/server/handlers/curriculum/courses/[id]/outline/preview/route')
  return POST(
    new Request('http://localhost/api/curriculum/courses/7/outline/preview', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ markdown }),
    }),
    { params: Promise.resolve({ id }) } as never,
  )
}

describe('POST course outline preview', () => {
  it('reports an added lesson and a changed card count without writing anything', async () => {
    const res = await call(
      '# Bridge basics\n\n1 modules, 2 lessons, 4 cards, about 15 minutes.\n\n## 1. Foundations\n- 1. Welcome (4 cards, ~5 min)\n- 2. Extra (1 card, ~2 min)\n',
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      applies: boolean
      diff: { added: number; removed: number; recounted: number }
      findings: unknown[]
    }
    expect(body.applies).toBe(false)
    expect(body.diff.added).toBe(1)
    expect(body.diff.removed).toBe(0)
    expect(body.diff.recounted).toBe(1)
    expect(body.findings).toEqual([])
  })

  it('reports a lesson removed from the pasted syllabus', async () => {
    const res = await call('# Bridge basics\n\n## 1. Foundations\n- 1. Other (1 card)\n')
    const body = (await res.json()) as { diff: { added: number; removed: number } }
    expect(body.diff.removed).toBe(1)
    expect(body.diff.added).toBe(1)
  })

  it('passes back the lines it could not read', async () => {
    const res = await call('# Bridge basics\n## 1. Foundations\n- 1. Welcome (3 cards)\nfree text')
    const body = (await res.json()) as { findings: { code: string; line: number }[] }
    expect(body.findings.map((f) => f.code)).toContain('unreadable_line')
    expect(body.findings[0]!.line).toBe(4)
  })

  it('returns 404 for a course that does not exist', async () => {
    courseOverview = null
    const res = await call('# x\n## 1. m\n- 1. l', '99')
    expect(res.status).toBe(404)
  })

  it('rejects an empty syllabus instead of parsing nothing', async () => {
    const res = await call('')
    expect(res.status).toBe(400)
  })

  it('refuses when no principal resolves', async () => {
    const { ApiError } = await import('../src/lib/api')
    refusal = new ApiError(401, 'Sign in first', undefined, 'unauthenticated')
    const res = await call('# x\n## 1. m\n- 1. l')
    expect(res.status).toBe(401)
  })
})
