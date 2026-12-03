/** The preview handler: units and counts from the records, the rules stated, and the caller signed in. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-prevapi-')), 'p.db')

// The preview is behind a principal like every other course read: an anonymous caller gets 401 and
// not a 404 that would say the course exists. See every-route-refuses-anonymous.
vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))
let R: typeof import('../src/server/handlers/courses/[slug]/preview/route')

type Body = {
  preview?: {
    title: string
    units: {
      title: string
      lessonCount: number
      lessons: { title: string; body: string | null }[]
    }[]
    completionRule: string | null
    completionRuleStated: boolean
    certificateIssued: boolean
    updatedAt: string
  }
  error?: string
  detail?: string
}

const get = async (slug: string) =>
  (await (
    await R.GET(new Request(`http://x/api/courses/${slug}/preview`), {
      params: Promise.resolve({ slug }),
    })
  ).json()) as Body

beforeAll(async () => {
  const { getDb, courses, tracks } = await import('@learning-hub/db')
  const db = getDb()
  db.delete(courses).run()
  db.delete(tracks).run()
  const track = db
    .insert(tracks)
    .values({ title: 'Foundations' })
    .returning({ id: tracks.id })
    .all()[0]!
  const spec = {
    modules: [
      { title: 'Foundations', lessons: [{ title: 'Welcome' }, { title: 'Setup' }] },
      { title: 'Practice', lessons: [{ title: 'Opening lead' }] },
    ],
    certificate: { minLessonCompletion: 1, requireFinalExam: true, requireProjects: true },
    finalExam: { passScore: 0.8, exercises: [{ prompt: 'p', answer: 'a' }] },
  }
  db.insert(courses)
    .values({
      trackId: track.id,
      title: 'Bridge basics',
      slug: 'bridge-basics',
      subtitle: 'Learn the table',
      level: 'beginner',
      language: 'en',
      estHours: 4,
      spec: spec as never,
      updatedAt: '2026-11-30T09:00:00.000Z',
    })
    .run()
  db.insert(courses).values({ trackId: track.id, title: 'No spec course', slug: 'no-spec' }).run()
  R = await import('../src/server/handlers/courses/[slug]/preview/route')
})

describe('the preview', () => {
  it('lists the units and the lesson count from the course records', async () => {
    const body = await get('bridge-basics')
    expect(body.preview?.units.map((unit) => [unit.title, unit.lessonCount])).toEqual([
      ['Foundations', 2],
      ['Practice', 1],
    ])
  })

  it('restates the completion rule the course carries', async () => {
    const body = await get('bridge-basics')
    expect(body.preview?.completionRuleStated).toBe(true)
    expect(body.preview?.completionRule).toContain('Finish every lesson')
    expect(body.preview?.completionRule).toContain('pass the final exam')
  })

  it('says no rule is set when the course carries none', async () => {
    const body = await get('no-spec')
    expect(body.preview?.completionRuleStated).toBe(false)
    expect(body.preview?.completionRule).toBeNull()
  })

  it('states whether a certificate is issued', async () => {
    expect((await get('bridge-basics')).preview?.certificateIssued).toBe(true)
    expect((await get('no-spec')).preview?.certificateIssued).toBe(false)
  })

  it('lists lessons as titles, with no body, because no course marks a public preview', async () => {
    const body = await get('bridge-basics')
    const lessons = body.preview?.units.flatMap((unit) => unit.lessons) ?? []
    expect(lessons.length).toBe(3)
    expect(lessons.every((lesson) => lesson.body === null)).toBe(true)
  })

  it('carries no enrolment count, learner names or reviews', async () => {
    const body = await get('bridge-basics')
    const keys = Object.keys(body.preview ?? {})
    expect(keys).not.toContain('enrolments')
    expect(keys).not.toContain('learners')
    expect(keys).not.toContain('reviews')
  })

  it('returns not-found for a slug that does not exist', async () => {
    const res = await R.GET(new Request('http://x/api/courses/nope/preview'), {
      params: Promise.resolve({ slug: 'nope' }),
    })
    expect(res.status).toBe(404)
  })
})
