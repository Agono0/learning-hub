/**
 * The saved exam plan route (spec 19.24, PLN-325): a plan is saved with its computed date and
 * assumptions, read back with its marks, replaced rather than duplicated on recompute, and
 * discarded with the count of blocks that went.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-plan-route-')), 'p.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let planRoute: typeof import('../src/server/handlers/exam-prep/plan/route')
let acceptRoute: typeof import('../src/server/handlers/exam-prep/accept/route')
let dbm: typeof import('@learning-hub/db')
let examId: number

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  planRoute = await import('../src/server/handlers/exam-prep/plan/route')
  acceptRoute = await import('../src/server/handlers/exam-prep/accept/route')

  const db = dbm.getDb()
  const deck = db.insert(dbm.decks).values({ name: 'Chemistry' }).returning().get()
  for (let i = 0; i < 30; i++) {
    db.insert(dbm.cards)
      .values({
        deckId: deck.id,
        type: 'basic',
        content: { front: `q${i}`, back: 'a' } as never,
        due: new Date().toISOString(),
        state: 2,
        stability: 2,
        difficulty: 5,
        reps: 3,
        lapses: 0,
        lastReview: new Date(Date.now() - 3 * 86_400_000).toISOString(),
      })
      .run()
  }
  examId = db
    .insert(dbm.examDates)
    .values({ title: 'Chemistry final', date: day(14) })
    .returning()
    .get().id
})

const save = (json: unknown) =>
  planRoute.POST(owner.request('/api/exam-prep/plan', { method: 'POST', json }))

describe('/api/exam-prep/plan', () => {
  it('401 without a session', async () => {
    const res = await planRoute.GET(
      new Request('http://localhost:3000/api/exam-prep/plan?examId=1', {
        headers: { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' },
      }),
    )
    expect(res.status).toBe(401)
  })

  it('saves the plan with its computed date and assumptions, and reads it back', async () => {
    const res = await save({ examId })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.saved.examId).toBe(examId)
    const assumptions = JSON.parse(body.saved.assumptionsJson)
    expect(assumptions.perDay).toBe(30)
    expect(assumptions.exam.slice(0, 10)).toBe(day(14))
    expect(body.marks.computedAt).toBe(body.saved.computedAt)

    const read = await planRoute.GET(owner.request(`/api/exam-prep/plan?examId=${examId}`))
    const readBody = await read.json()
    expect(readBody.saved.examId).toBe(examId)
    expect(readBody.marks.offerRecompute).toBe(true)
  })

  it('replaces the saved plan on recompute instead of adding a second', async () => {
    const before = dbm.listSavedExamPlans().length
    const res = await save({ examId, perDay: 10 })
    const body = await res.json()
    expect(dbm.listSavedExamPlans()).toHaveLength(before)
    expect(JSON.parse(body.saved.assumptionsJson).perDay).toBe(10)
  })

  it('discards an accepted plan and states how many blocks went', async () => {
    const accepted = await acceptRoute.POST(
      owner.request('/api/exam-prep/accept', { method: 'POST', json: { examId } }),
    )
    const acceptedBody = await accepted.json()
    expect(acceptedBody.blockCount).toBeGreaterThan(0)

    const res = await planRoute.DELETE(
      owner.request(`/api/exam-prep/plan?examId=${examId}`, { method: 'DELETE' }),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.discarded).toBe(true)
    expect(body.blocksRemoved).toBe(acceptedBody.blockCount)
    expect(dbm.getSavedExamPlan(examId)).toBeNull()
    expect(dbm.getPlanAcceptance(examId)).toBeNull()
  })

  it('404 for an exam that does not exist', async () => {
    const res = await save({ examId: 4242 })
    expect(res.status).toBe(404)
  })
})
