/** /api/curriculum/extensions: one learner moves, the reason is required, the course end holds. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-extapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const OWNER = await (await import('./helpers/owner-auth')).testOwnerId()

const DAY = 24 * 60 * 60 * 1000
const now = Date.now()

let R: typeof import('../src/server/handlers/curriculum/extensions/route')
let assignmentId = 0
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const schema = await import('@learning-hub/db')
  const client = db.getDb()
  client.delete(schema.extensions).run()
  client.delete(schema.enrollments).run()
  client.delete(schema.assignments).run()
  client.delete(schema.courses).run()
  client.delete(schema.tracks).run()
  const track = client
    .insert(schema.tracks)
    .values({ title: 'Art' })
    .returning({ id: schema.tracks.id })
    .all()[0]!
  const courseId = client
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Drawing', endsAt: now + 20 * DAY })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
  assignmentId = client
    .insert(schema.assignments)
    .values({
      courseId,
      title: 'Sketch',
      dueAt: now + 2 * DAY,
      pointsMax: 100,
      state: 'published',
      createdAt: '',
      updatedAt: '',
    })
    .returning({ id: schema.assignments.id })
    .all()[0]!.id
  for (const userId of ['sara', 'omar']) {
    client.insert(schema.enrollments).values({ courseId, userId, state: 'active' }).run()
  }
  R = await import('../src/server/handlers/curriculum/extensions/route')
})

describe('the extensions route', () => {
  it('declares its access and refuses a missing assignment id', async () => {
    expect(R.access.visibility).toBe('workspace')
    expect(R.access.capability).toBe('courses.extensions.manage')
    const res = await R.GET(new Request('http://x/api'))
    expect(res.status).toBe(400)
  })

  it('grants one learner and leaves the other due time as it was', async () => {
    const before = (await (
      await R.GET(new Request(`http://x/api?assignmentId=${assignmentId}`))
    ).json()) as { learners: { userId: string; dueAt: number | null }[] }
    const res = await R.POST(
      req({
        action: 'grant',
        assignmentId,
        userId: 'sara',
        dueAt: now + 5 * DAY,
        reason: 'illness',
        grantedBy: OWNER,
      }),
    )
    const body = (await res.json()) as {
      ok: boolean
      learners: { userId: string; dueAt: number | null }[]
      extensions: { affectsCompletion: boolean }[]
    }
    expect(body.ok).toBe(true)
    const omarBefore = before.learners.find((row) => row.userId === 'omar')!
    const omarAfter = body.learners.find((row) => row.userId === 'omar')!
    expect(JSON.stringify(omarAfter.dueAt)).toBe(JSON.stringify(omarBefore.dueAt))
    expect(body.extensions[0]!.affectsCompletion).toBe(false)
  })

  it('refuses a missing reason and a date past the course end', async () => {
    const noReason = await R.POST(
      req({
        action: 'grant',
        assignmentId,
        userId: 'omar',
        dueAt: now + 3 * DAY,
        reason: '',
        grantedBy: OWNER,
      }),
    )
    expect(noReason.status).toBe(400)
    expect(((await noReason.json()) as { error: string }).error).toBe('reason_required')
    const pastEnd = await R.POST(
      req({
        action: 'grant',
        assignmentId,
        userId: 'omar',
        dueAt: now + 30 * DAY,
        reason: 'other',
        grantedBy: OWNER,
      }),
    )
    expect(pastEnd.status).toBe(400)
    const body = (await pastEnd.json()) as { error: string; detail: { courseEndsAt: number } }
    expect(body.error).toBe('past_course_end')
    expect(body.detail.courseEndsAt).toBe(now + 20 * DAY)
  })

  it('withdraws and restores the course due time', async () => {
    const view = (await (
      await R.GET(new Request(`http://x/api?assignmentId=${assignmentId}`))
    ).json()) as { extensions: { id: string }[] }
    const res = await R.POST(
      req({ action: 'withdraw', extensionId: Number(view.extensions[0]!.id) }),
    )
    const body = (await res.json()) as {
      learners: { userId: string; dueAt: number | null }[]
      extensions: { withdrawnAt: number | null }[]
    }
    expect(body.learners.find((row) => row.userId === 'sara')!.dueAt).toBe(now + 2 * DAY)
    expect(body.extensions[0]!.withdrawnAt).not.toBeNull()
  })
})
