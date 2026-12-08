/**
 * The exam-prep routes act on an exam the caller can see (#2421).
 *
 * Every one of them takes an `examId` from the request - the body on the three writes, the query on
 * the plan's read and discard - and then plans, accepts, saves, regenerates or discards work for
 * it. The id alone selected the exam row, so another workspace's exam could be planned against,
 * accepted, or have its plan thrown away. The exam date carries the workspace that owns it, so the
 * guard is a scoped read of that row and the answer is the same "exam not found" a missing id gets.
 *
 * The rows these routes write carry a workspace column nothing fills today; the guard is what keeps
 * them inside the caller's workspace until that writer gap closes.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-prep-ws-')), 'p.db')

const OTHER = 'ws-somebody-else'

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let dbm: typeof import('@learning-hub/db')
let planRoute: typeof import('../src/server/handlers/exam-prep/plan/route')
let acceptRoute: typeof import('../src/server/handlers/exam-prep/accept/route')
let regenerateRoute: typeof import('../src/server/handlers/exam-prep/plan/regenerate/route')
let ownExam: number
let otherExam: number

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)

const post = (route: { POST: (req: Request) => Promise<Response> }, path: string, json: unknown) =>
  route.POST(owner.request(path, { method: 'POST', json }))

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  planRoute = await import('../src/server/handlers/exam-prep/plan/route')
  acceptRoute = await import('../src/server/handlers/exam-prep/accept/route')
  regenerateRoute = await import('../src/server/handlers/exam-prep/plan/regenerate/route')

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
  // The caller's own exam: an install-level row, the shape every pre-workspace exam has.
  ownExam = db
    .insert(dbm.examDates)
    .values({ title: 'Chemistry final', date: day(14) })
    .returning()
    .get().id
  otherExam = db
    .insert(dbm.examDates)
    .values({ title: 'Someone else final', date: day(14), workspaceId: OTHER })
    .returning()
    .get().id
})

describe('an exam from another workspace', () => {
  it('cannot be planned against, and no plan is saved for it', async () => {
    const res = await post(planRoute, '/api/exam-prep/plan', { examId: otherExam })
    expect(res.status).toBe(404)
    expect(dbm.getSavedExamPlan(otherExam)).toBeNull()
  })

  it('cannot be read through the saved plan', async () => {
    const db = dbm.getDb()
    db.insert(dbm.savedExamPlans)
      .values({ examId: otherExam, computedAt: new Date().toISOString(), assumptionsJson: '{}' })
      .run()
    const res = await planRoute.GET(owner.request(`/api/exam-prep/plan?examId=${otherExam}`))
    expect(res.status).toBe(404)
  })

  it('cannot be discarded, and its saved plan survives the attempt', async () => {
    const res = await planRoute.DELETE(
      owner.request(`/api/exam-prep/plan?examId=${otherExam}`, { method: 'DELETE' }),
    )
    expect(res.status).toBe(404)
    expect(dbm.getSavedExamPlan(otherExam)).not.toBeNull()
  })

  it('cannot be accepted, and no acceptance is recorded for it', async () => {
    const res = await post(acceptRoute, '/api/exam-prep/accept', { examId: otherExam })
    expect(res.status).toBe(404)
    expect(dbm.getPlanAcceptance(otherExam)).toBeNull()
  })

  it('cannot be regenerated, and no version is stored for it', async () => {
    const res = await post(regenerateRoute, '/api/exam-prep/plan/regenerate', { examId: otherExam })
    expect(res.status).toBe(404)
    expect(dbm.listPlanVersions(otherExam)).toHaveLength(0)
  })
})

describe('an exam in the caller’s workspace, which is the control', () => {
  it('saves, reads back, regenerates and accepts its plan', async () => {
    const saved = await post(planRoute, '/api/exam-prep/plan', { examId: ownExam })
    expect(saved.status).toBe(200)
    expect(dbm.getSavedExamPlan(ownExam)).not.toBeNull()

    const read = await planRoute.GET(owner.request(`/api/exam-prep/plan?examId=${ownExam}`))
    expect(read.status).toBe(200)

    const regenerated = await post(regenerateRoute, '/api/exam-prep/plan/regenerate', {
      examId: ownExam,
    })
    expect(regenerated.status).toBe(200)
    expect(dbm.listPlanVersions(ownExam)).toHaveLength(1)

    const accepted = await post(acceptRoute, '/api/exam-prep/accept', { examId: ownExam })
    expect(accepted.status).toBe(200)
    expect(((await accepted.json()) as { blockCount: number }).blockCount).toBeGreaterThan(0)
  })
})
