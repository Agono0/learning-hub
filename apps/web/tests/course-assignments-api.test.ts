/** /api/curriculum/assignments through the handler: the guard, the draft rule, the lock. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-asgapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/assignments/route')
let courseId = 0
const DUE = Date.UTC(2026, 11, 10, 17, 0)
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  const { getDb } = await import('@learning-hub/db')
  const S = await import('@learning-hub/db')
  const db = getDb()
  db.delete(S.assignments).run()
  db.delete(S.courses).run()
  db.delete(S.tracks).run()
  const track = db
    .insert(S.tracks)
    .values({ title: 'Design' })
    .returning({ id: S.tracks.id })
    .all()[0]!
  courseId = db
    .insert(S.courses)
    .values({ trackId: track.id, title: 'Poster' })
    .returning({ id: S.courses.id })
    .all()[0]!.id
  // Handing work in needs a learner of the course, so the account these requests act as is enrolled.
  const owner = await (await import('./helpers/owner-auth')).testOwnerId()
  db.insert(S.enrollments)
    .values({ courseId, userId: owner, state: 'active', enrolledAt: Date.now() })
    .run()
  R = await import('../src/server/handlers/curriculum/assignments/route')
})

describe('publishing an assignment', () => {
  it('names both missing fields, then publishes it and serves it', async () => {
    const refused = await R.POST(
      req({ action: 'create', courseId, title: 'Poster brief', publish: true }),
    )
    expect(refused.status).toBe(400)
    expect(((await refused.json()) as { error: string }).error).toBe('missing_fields')

    const created = await R.POST(req({ action: 'create', courseId, title: 'Poster brief' }))
    const id = ((await created.json()) as { id: number }).id
    // The desk reads its own draft by id. A learner reading the same id gets 404, on the learner
    // branch of the same route: course-assignments-learner-scope.test.ts proves that side.
    const draft = (await (await R.GET(new Request(`http://x/api?id=${id}`))).json()) as {
      assignment: { state: string }
    }
    expect(draft.assignment.state).toBe('draft')
    expect(
      (await R.POST(req({ action: 'update', id, dueAt: DUE, zone: 'Africa/Cairo', pointsMax: 20 })))
        .status,
    ).toBe(200)
    expect((await R.POST(req({ action: 'publish', id }))).status).toBe(200)
    const shown = (await (await R.GET(new Request(`http://x/api?id=${id}`))).json()) as {
      assignment: { judgingBasis: string; state: string }
    }
    expect(shown.assignment.state).toBe('published')
    expect(shown.assignment.judgingBasis).toBe('Marked out of 20 against the instructions below.')
  })
})

describe('the points lock', () => {
  it('refuses a maximum change once work exists and still takes instructions', async () => {
    const created = await R.POST(
      req({
        action: 'create',
        courseId,
        title: 'Rough',
        dueAt: DUE,
        zone: 'Africa/Cairo',
        pointsMax: 10,
        publish: true,
      }),
    )
    const id = ((await created.json()) as { id: number }).id
    const S = await import('../src/server/handlers/curriculum/submissions/route')
    await S.POST(
      new Request('http://x/api', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'submit', assignmentId: id, text: 'My work' }),
      }),
    )
    const locked = await R.POST(req({ action: 'update', id, pointsMax: 30 }))
    expect(locked.status).toBe(409)
    expect(((await locked.json()) as { error: string }).error).toBe('points_locked')
    expect((await R.POST(req({ action: 'update', id, instructions: 'Clearer.' }))).status).toBe(200)
    const list = (await (await R.GET(new Request(`http://x/api?courseId=${courseId}`))).json()) as {
      assignments: { title: string }[]
    }
    expect(list.assignments.map((a) => a.title)).toContain('Rough')
  })

  it('rejects a bad maximum and an unknown assignment', async () => {
    const bad = await R.POST(
      req({
        action: 'create',
        courseId,
        title: 'Bad',
        dueAt: DUE,
        zone: 'Africa/Cairo',
        pointsMax: 0,
        publish: true,
      }),
    )
    expect(((await bad.json()) as { error: string }).error).toBe('bad_points')
    expect((await R.POST(req({ action: 'publish', id: 999_999 }))).status).toBe(404)
  })
})
