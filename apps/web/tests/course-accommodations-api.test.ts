/** /api/curriculum/accommodations: one learner sees a line, another sees nothing (LMS-169..175). */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-accapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const OWNER = await (await import('./helpers/owner-auth')).testOwnerId()

let R: typeof import('../src/server/handlers/curriculum/accommodations/route')
let courseId = 0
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
  client.delete(schema.accommodationReviews).run()
  client.delete(schema.attemptRuns).run()
  client.delete(schema.accommodations).run()
  client.delete(schema.courses).run()
  client.delete(schema.tracks).run()
  const track = client
    .insert(schema.tracks)
    .values({ title: 'Art' })
    .returning({ id: schema.tracks.id })
    .all()[0]!
  courseId = client
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
  R = await import('../src/server/handlers/curriculum/accommodations/route')
})

describe('the accommodations route', () => {
  it('declares its access and refuses a course it was not given', async () => {
    expect(R.access.capability).toBe('courses.accommodations.manage')
    expect((await R.GET(new Request('http://x/api'))).status).toBe(400)
  })

  it('grants a quarter more time and shows the line to that learner only', async () => {
    const res = await R.POST(
      req({
        action: 'grant',
        courseId,
        userId: 'sara',
        factor: { kind: 'percent', percent: 25 },
        reason: 'illness',
        note: 'internal',
        grantedBy: OWNER,
      }),
    )
    expect(((await res.json()) as { ok: boolean }).ok).toBe(true)
    const mine = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}&learnerId=sara&role=learner`))
    ).json()) as { line: string | null }
    expect(mine.line).toContain('a quarter more time')
    const other = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}&learnerId=omar&role=learner`))
    ).json()) as { line: string | null }
    expect(other.line).toBeNull()
  })

  it('carries no reason code and no note in the learner line', async () => {
    const mine = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}&learnerId=sara&role=learner`))
    ).json()) as { line: string }
    expect(mine.line).not.toContain('illness')
    expect(mine.line).not.toContain('internal')
  })

  it('gives the owner a count and the teacher no count', async () => {
    const owner = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}&role=owner`))
    ).json()) as { count: number | null; accommodations: unknown[] }
    expect(owner.count).toBe(1)
    const teacher = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}&role=teacher`))
    ).json()) as { count: number | null }
    expect(teacher.count).toBeNull()
  })

  it('lists a live grant as unreviewed and records the learner request', async () => {
    const owner = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}&role=owner`))
    ).json()) as { reviews: { reviewId: number; decision: string | null }[] }
    expect(owner.reviews[0]!.decision).toBeNull()
    const asked = await R.POST(req({ action: 'request', courseId, userId: 'sara' }))
    expect(((await asked.json()) as { ok: boolean }).ok).toBe(true)
    const after = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}&role=owner`))
    ).json()) as { reviews: { itemKind: string }[] }
    expect(after.reviews.some((row) => row.itemKind === 'request')).toBe(true)
  })

  it('hides the learner own line without changing the grant', async () => {
    const owner = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}&role=owner`))
    ).json()) as { accommodations: { id: string; withdrawnAt: number | null }[] }
    const id = Number(owner.accommodations[0]!.id)
    await R.POST(req({ action: 'hide', accommodationId: id, hidden: true }))
    const mine = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}&learnerId=sara&role=learner`))
    ).json()) as { line: string | null }
    expect(mine.line).toBeNull()
    const still = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}&role=owner`))
    ).json()) as { count: number | null }
    expect(still.count).toBe(1)
  })
})
