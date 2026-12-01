/**
 * Plan drift and regeneration (spec 19/03, PLN-125): a saved plan reports what moved, regeneration
 * stores a new version and replaces the saved plan, and an unknown exam is refused.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-drift-route-')), 'd.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let planRoute: typeof import('../src/server/handlers/exam-prep/plan/route')
let driftRoute: typeof import('../src/server/handlers/exam-prep/plan/drift/route')
let regenRoute: typeof import('../src/server/handlers/exam-prep/plan/regenerate/route')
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
  driftRoute = await import('../src/server/handlers/exam-prep/plan/drift/route')
  regenRoute = await import('../src/server/handlers/exam-prep/plan/regenerate/route')

  const db = dbm.getDb()
  const deck = db.insert(dbm.decks).values({ name: 'Physics' }).returning().get()
  for (let i = 0; i < 25; i++) {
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
    .values({ title: 'Physics final', date: day(12) })
    .returning()
    .get().id
})

describe('plan drift and regeneration', () => {
  it('401 without a session on both routes', async () => {
    const headers = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }
    expect(
      (
        await driftRoute.GET(
          new Request(`http://localhost:3000/api/exam-prep/plan/drift?examId=${examId}`, {
            headers,
          }),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await regenRoute.POST(
          new Request('http://localhost:3000/api/exam-prep/plan/regenerate', {
            method: 'POST',
            headers,
            body: JSON.stringify({ examId }),
          }),
        )
      ).status,
    ).toBe(401)
  })

  it('404 for an exam with no saved plan', async () => {
    const res = await driftRoute.GET(owner.request(`/api/exam-prep/plan/drift?examId=${examId}`))
    expect(res.status).toBe(404)
  })

  it('reports no drift right after a plan is saved', async () => {
    const saved = await planRoute.POST(
      owner.request('/api/exam-prep/plan', { method: 'POST', json: { examId } }),
    )
    expect(saved.status).toBe(200)
    const res = await driftRoute.GET(owner.request(`/api/exam-prep/plan/drift?examId=${examId}`))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.stale).toBe(false)
    expect(body.staleBecause).toEqual([])
    expect(body.computedAt).toBeTruthy()
    expect(body.offer.offerRegenerate).toBe(true)
  })

  it('regenerates into a new version and replaces the saved plan', async () => {
    const before = dbm.listPlanVersions(examId).length
    const res = await regenRoute.POST(
      owner.request('/api/exam-prep/plan/regenerate', { method: 'POST', json: { examId } }),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.version.id).toBeGreaterThan(0)
    expect(body.stale).toBe(false)
    expect(dbm.listPlanVersions(examId).length).toBe(before + 1)
    expect(dbm.getSavedExamPlan(examId)?.computedAt).toBe(body.saved.computedAt)
    expect(dbm.listSavedExamPlans().filter((p) => p.examId === examId)).toHaveLength(1)
  })

  it('404 for an exam that does not exist', async () => {
    const res = await regenRoute.POST(
      owner.request('/api/exam-prep/plan/regenerate', { method: 'POST', json: { examId: 9999 } }),
    )
    expect(res.status).toBe(404)
  })
})
