/** /api/curriculum/exam-attempts and the retake rules on the exam submit route (LMS-224). */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { testOwnerId } from './helpers/owner-auth'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/exam-attempts/route')
let courseId = 0
const get = (qs: string) => new Request(`http://x/api/curriculum/exam-attempts?${qs}`)
const post = (body: Record<string, unknown>) =>
  new Request('http://x/api/curriculum/exam-attempts', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  const spec = { finalExam: { passScore: 0.5, exercises: [{}, {}] } } as never
  courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Drawing', spec })
    .returning()
    .all()[0]!.id
  // The attempts belong to the learner who will read them: the retake allowance counts only the
  // attempts that carry a learner, so a fixture without one has no attempts to limit (migration 741).
  const learner = await testOwnerId()
  for (const score of [0.4, 0.8]) {
    client
      .insert(db.courseExamAttempts)
      .values({
        courseId,
        score,
        passed: score >= 0.5,
        results: [score, score],
        takenAt: new Date().toISOString(),
        learnerId: learner,
      })
      .run()
  }
  R = await import('../src/server/handlers/curriculum/exam-attempts/route')
})

describe('exam attempts API', () => {
  it('lists both attempts with labels and states there is no limit yet', async () => {
    const out = (await (await R.GET(get(`courseId=${courseId}`))).json()) as {
      attempts: { label: string | null }[]
      policy: { maxAttempts: number | null }
      staff: boolean
    }
    expect(out.attempts.map((a) => a.label)).toEqual(['best_and_latest', null])
    // The limit is stated by the panel from these numbers and the catalog keys, so the payload
    // carries no English sentence of its own (LMS-224, issue 3831).
    expect(out.policy.maxAttempts).toBeNull()
    expect(out).not.toHaveProperty('limitNotice')
    expect(out.staff).toBe(true)
  })

  it('sets the rules, then states the limit and blocks a retake past it', async () => {
    const set = await R.POST(
      post({ action: 'setRules', courseId, cooldownMinutes: null, maxAttempts: 2 }),
    )
    expect(set.status).toBe(200)
    const out = (await (await R.GET(get(`courseId=${courseId}`))).json()) as {
      retake: { allowed: boolean; reason?: string }
      policy: { maxAttempts: number | null }
    }
    expect(out.retake).toMatchObject({ allowed: false, reason: 'limit' })
    expect(out.policy.maxAttempts).toBe(2)
    const exam = await import('../src/server/handlers/curriculum/courses/[id]/exam/route')
    const blocked = await exam.POST(
      new Request('http://x/api/curriculum/courses/1/exam', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ answers: [] }),
      }),
      { params: Promise.resolve({ id: String(courseId) }) } as never,
    )
    expect(blocked.status).toBe(409)
    expect(((await blocked.json()) as { error: string }).error).toBe('limit')
  })

  it('reviews an attempt, and 404s one that is not in the course', async () => {
    const list = (await (await R.GET(get(`courseId=${courseId}`))).json()) as {
      attempts: { id: number }[]
    }
    const ok = await R.GET(get(`courseId=${courseId}&attemptId=${list.attempts[0]!.id}`))
    expect(ok.status).toBe(200)
    expect((await R.GET(get(`courseId=${courseId}&attemptId=99999`))).status).toBe(404)
  })

  it('refuses a bad rule value, and needs a course id', async () => {
    const bad = await R.POST(
      post({ action: 'setRules', courseId, cooldownMinutes: 0, maxAttempts: null }),
    )
    expect(bad.status).toBe(400)
    expect((await R.GET(get(''))).status).toBe(400)
  })
})

describe('deleting an attempt and taking it back (LMS-228)', () => {
  const del = (body: Record<string, unknown>) =>
    new Request('http://x/api/curriculum/exam-attempts', {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })

  it('states the cost first, then hides the attempt and restores it on undo', async () => {
    const list = (await (await R.GET(get(`courseId=${courseId}`))).json()) as {
      attempts: { id: number; score: number }[]
    }
    const target = list.attempts[0]!
    const preview = (await (
      await R.GET(get(`courseId=${courseId}&deletePreview=1&attemptId=${target.id}`))
    ).json()) as { ok: boolean; preview: { losesBest: boolean; remaining: number } }
    expect(preview.ok).toBe(true)
    expect(preview.preview.remaining).toBe(list.attempts.length - 1)

    const deleted = (await (await R.DELETE(del({ courseId, attemptId: target.id }))).json()) as {
      ok: boolean
      ids: number[]
      undoUntil: number
    }
    expect(deleted.ok).toBe(true)
    expect(deleted.ids).toEqual([target.id])
    const after = (await (await R.GET(get(`courseId=${courseId}`))).json()) as {
      attempts: { id: number }[]
    }
    expect(after.attempts.map((a) => a.id)).not.toContain(target.id)

    const undone = await R.POST(post({ action: 'undoDelete', courseId, ids: deleted.ids }))
    expect(undone.status).toBe(200)
    const back = (await (await R.GET(get(`courseId=${courseId}`))).json()) as {
      attempts: { id: number }[]
    }
    expect(back.attempts.map((a) => a.id)).toContain(target.id)
  })

  it('404s a delete of an attempt that is not in the course', async () => {
    expect((await R.DELETE(del({ courseId, attemptId: 999999 }))).status).toBe(404)
  })
})

describe('the attempts route reads as the signed-in learner (LMS-223)', () => {
  it('shows my attempts and not the attempts of another learner', async () => {
    const { testOwnerId } = await import('./helpers/owner-auth')
    const me = await testOwnerId()
    const db = await import('@learning-hub/db')
    const client = db.getDb()
    const at = new Date().toISOString()
    // Two rows that only differ by learner: if the route forgot to pass the actor, both would show.
    client
      .insert(db.courseExamAttempts)
      .values({ courseId, score: 0.99, passed: true, results: [1, 1], takenAt: at, learnerId: me })
      .run()
    client
      .insert(db.courseExamAttempts)
      .values({
        courseId,
        score: 0.13,
        passed: false,
        results: [0, 0],
        takenAt: at,
        learnerId: 'someone-else',
      })
      .run()
    const out = (await (await R.GET(get(`courseId=${courseId}`))).json()) as {
      attempts: { score: number }[]
    }
    const scores = out.attempts.map((a) => a.score)
    expect(scores).toContain(0.99)
    expect(scores).not.toContain(0.13)
  })
})
