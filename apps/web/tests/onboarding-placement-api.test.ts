/**
 * The placement routes against a real database (LMS-081): the check is optional, graded on the
 * server, never shows an answer, and a skip writes nothing.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  addBankItem,
  courses,
  createBank,
  getDb,
  lessons,
  pinCourseBank,
  placementResults,
  tracks,
  units,
} from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-place-')), 'place.db')

const ORIGIN = 'http://localhost:3000'

let route: typeof import('@/server/handlers/onboarding/placement/route')
let resultRoute: typeof import('@/server/handlers/onboarding/placement/result/route')
let owner: TestOwner
let courseId: number

const mcq = (unit: string | null, answer: number, prompt: string) => ({
  type: 'mcq',
  prompt,
  options: ['a', 'b', 'c'],
  answer,
  explanation: 'do not leak',
  ...(unit ? { placementUnit: unit } : {}),
})

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  route = await import('@/server/handlers/onboarding/placement/route')
  resultRoute = await import('@/server/handlers/onboarding/placement/result/route')
  const db = getDb()
  const track = db.insert(tracks).values({ title: 'T' }).returning().all()[0]!
  const course = db
    .insert(courses)
    .values({ trackId: track.id, title: 'Course', publishedAt: Date.now() })
    .returning()
    .all()[0]!
  courseId = course.id
  const u = ['one', 'two'].map(
    (slug, order) =>
      db.insert(units).values({ courseId, title: slug, slug, order }).returning().all()[0]!,
  )
  db.insert(lessons).values({ unitId: u[0]!.id, title: 'First lesson', order: 0 }).run()
  db.insert(lessons).values({ unitId: u[1]!.id, title: 'Second lesson', order: 0 }).run()
  const bank = createBank({ workspaceId: null }, { ownerId: 'author', title: 'B' })
  addBankItem({ workspaceId: null }, bank.id, mcq('one', 1, 'q1'), 'author')
  addBankItem({ workspaceId: null }, bank.id, mcq('two', 2, 'q2'), 'author')
  addBankItem({ workspaceId: null }, bank.id, mcq(null, 0, 'exam question'), 'author')
  pinCourseBank({ workspaceId: null }, { courseId, bankId: bank.id, by: 'author' })
})

const url = (path: string) => `/api/onboarding/placement${path}?courseId=${courseId}`

describe('/api/onboarding/placement', () => {
  it('refuses a caller with no session', async () => {
    const res = await route.GET(new Request(`${ORIGIN}${url('')}`))
    expect(res.status).toBe(401)
  })

  it('answers the items with no answer, the stated length and the three honest notes', async () => {
    const res = await route.GET(owner.request(url('')))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      items: { key: string; prompt: string }[]
      maxItems: number
      minutes: number
      notes: string[]
      latest: unknown
    }
    expect(body.items.map((i) => i.prompt)).toEqual(['q1', 'q2'])
    expect(JSON.stringify(body.items)).not.toMatch(/do not leak|"answer"/)
    expect(body.maxItems).toBe(15)
    expect(body.minutes).toBeLessThan(10)
    expect(body.notes).toContain('placementCheck.note.rough')
    expect(body.latest).toBeNull()
  })

  it('asks for a course id', async () => {
    const res = await route.GET(owner.request('/api/onboarding/placement'))
    expect(res.status).toBe(400)
  })

  it('answers 404 for a course with no check and 409 for a draft', async () => {
    const db = getDb()
    const track = db.insert(tracks).values({ title: 'T3' }).returning().all()[0]!
    const bare = db
      .insert(courses)
      .values({ trackId: track.id, title: 'Bare', publishedAt: Date.now() })
      .returning()
      .all()[0]!
    const none = await route.GET(owner.request(`/api/onboarding/placement?courseId=${bare.id}`))
    expect(none.status).toBe(404)
    const draft = db
      .insert(courses)
      .values({ trackId: track.id, title: 'Draft' })
      .returning()
      .all()[0]!
    const closed = await route.GET(owner.request(`/api/onboarding/placement?courseId=${draft.id}`))
    expect(closed.status).toBe(409)
  })

  it('a skip answers the first lesson and writes nothing', async () => {
    const before = getDb().select().from(placementResults).all().length
    const res = await route.POST(
      owner.request('/api/onboarding/placement', {
        method: 'POST',
        json: { courseId, skip: true },
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { skipped: boolean; firstLesson: { title: string } }
    expect(body.skipped).toBe(true)
    expect(body.firstLesson.title).toBe('First lesson')
    expect(getDb().select().from(placementResults).all().length).toBe(before)
    const read = await resultRoute.GET(owner.request(url('/result')))
    expect(((await read.json()) as { result: unknown }).result).toBeNull()
  })

  it('refuses an empty submission', async () => {
    const res = await route.POST(
      owner.request('/api/onboarding/placement', {
        method: 'POST',
        json: { courseId, answers: {} },
      }),
    )
    expect(res.status).toBe(400)
  })

  it('grades a submission, places at a unit, and refuses a retake inside 7 days', async () => {
    const offer = (await (await route.GET(owner.request(url('')))).json()) as {
      items: { key: string }[]
    }
    const send = () =>
      route.POST(
        owner.request('/api/onboarding/placement', {
          method: 'POST',
          json: {
            courseId,
            answers: { [offer.items[0]!.key]: { choice: 1 }, [offer.items[1]!.key]: { choice: 0 } },
          },
        }),
      )
    const res = await send()
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      result: { correctCount: number; itemCount: number; placedUnit: { slug: string } }
    }
    expect(body.result.correctCount).toBe(1)
    expect(body.result.itemCount).toBe(2)
    expect(body.result.placedUnit.slug).toBe('two')
    expect(JSON.stringify(body.result)).not.toMatch(/"score"|"grade"/)
    const withEvent = body as unknown as {
      event: { name: string; fields: Record<string, unknown> }
    }
    expect(withEvent.event.name).toBe('placement.check.completed')
    expect(withEvent.event.fields).toEqual({
      courseId: String(courseId),
      correctCount: 1,
      itemCount: 2,
    })
    const again = await send()
    expect(again.status).toBe(409)
    expect(((await again.json()) as { code: string }).code).toBe('too_soon')
    const read = (await (await resultRoute.GET(owner.request(url('/result')))).json()) as {
      result: { placedUnit: { slug: string } }
      history: unknown[]
    }
    expect(read.result.placedUnit.slug).toBe('two')
    expect(read.history).toHaveLength(1)
  })
})

describe('the graded exam of the same course (LMS-081 rule 7)', () => {
  it('never draws a placement item', async () => {
    const exam = await import('@/server/handlers/curriculum/courses/[id]/exam/route')
    const res = await exam.GET(owner.request(`/api/curriculum/courses/${courseId}/exam`), {
      params: Promise.resolve({ id: String(courseId) }),
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { exercises: { prompt: string }[] }
    expect(body.exercises.map((e) => e.prompt)).toEqual(['exam question'])
  })
})

describe('the plan starts where the learner was placed (LMS-081 rule 6)', () => {
  it('the outline route says where, and the syllabus itself keeps course order', async () => {
    const outlineRoute = await import('@/server/handlers/curriculum/courses/[id]/outline/route')
    const res = await outlineRoute.GET(
      owner.request(`/api/curriculum/courses/${courseId}/outline`),
      {
        params: Promise.resolve({ id: String(courseId) }),
      },
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      outline: { modules: { title: string }[] }
      placement: { placedModuleId: number; title: string } | null
    }
    expect(body.placement?.title).toBe('two')
    expect(body.outline.modules.map((m) => m.title)).toEqual(['one', 'two'])
  })

  it('the plan export lists the placed unit first and drops no lesson', async () => {
    const planRoute = await import('@/server/handlers/curriculum/courses/[id]/outline/plan/route')
    const res = await planRoute.GET(
      owner.request(
        `/api/curriculum/courses/${courseId}/outline/plan?minutesPerWeek=600&format=csv`,
      ),
      { params: Promise.resolve({ id: String(courseId) }) },
    )
    expect(res.status).toBe(200)
    const csv = await res.text()
    expect(csv.indexOf('Second lesson')).toBeGreaterThan(-1)
    expect(csv.indexOf('First lesson')).toBeGreaterThan(-1)
    expect(csv.indexOf('Second lesson')).toBeLessThan(csv.indexOf('First lesson'))
  })

  it('a learner with no placement gets course order', async () => {
    const db = getDb()
    const track = db.insert(tracks).values({ title: 'T4' }).returning().all()[0]!
    const fresh = db
      .insert(courses)
      .values({ trackId: track.id, title: 'No placement', publishedAt: Date.now() })
      .returning()
      .all()[0]!
    const u = ['one', 'two'].map(
      (slug, order) =>
        db
          .insert(units)
          .values({ courseId: fresh.id, title: slug, slug, order })
          .returning()
          .all()[0]!,
    )
    db.insert(lessons).values({ unitId: u[0]!.id, title: 'Alpha lesson', order: 0 }).run()
    db.insert(lessons).values({ unitId: u[1]!.id, title: 'Beta lesson', order: 0 }).run()
    const planRoute = await import('@/server/handlers/curriculum/courses/[id]/outline/plan/route')
    const res = await planRoute.GET(
      owner.request(
        `/api/curriculum/courses/${fresh.id}/outline/plan?minutesPerWeek=600&format=csv`,
      ),
      { params: Promise.resolve({ id: String(fresh.id) }) },
    )
    const csv = await res.text()
    expect(csv.indexOf('Alpha lesson')).toBeGreaterThan(-1)
    expect(csv.indexOf('Alpha lesson')).toBeLessThan(csv.indexOf('Beta lesson'))
  })
})
