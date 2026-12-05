/** /api/curriculum/gradebook: weights, the missing rule and the total. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-gbapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const OWNER = await (await import('./helpers/owner-auth')).testOwnerId()

let R: typeof import('../src/server/handlers/curriculum/gradebook/route')
let courseId = 0
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  const mod = await import('@learning-hub/db')
  const schema = await import('@learning-hub/db')
  const db = mod.getDb()
  db.delete(schema.gradeHistory).run()
  db.delete(schema.gradeItems).run()
  db.delete(schema.gradePeriods).run()
  db.delete(schema.gradeCategories).run()
  db.delete(schema.gradebookSettings).run()
  db.delete(schema.courses).run()
  db.delete(schema.tracks).run()
  const track = db
    .insert(schema.tracks)
    .values({ title: 'Art' })
    .returning({ id: schema.tracks.id })
    .all()[0]!
  courseId = db
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
  R = await import('../src/server/handlers/curriculum/gradebook/route')
})

describe('the gradebook', () => {
  it('warns when the weights miss 100, records the change and switches the missing rule', async () => {
    const empty = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}`))
    ).json()) as {
      categories: unknown[]
      weights: number
    }
    expect(empty.categories).toEqual([])
    expect(empty.weights).toBe(0)
    const set = await R.POST(
      req({
        action: 'categories',
        courseId,
        categories: [{ label: 'Exercises', weight: 60 }],
        actorId: OWNER,
      }),
    )
    expect(set.status).toBe(200)
    const warned = (await set.json()) as { warning: string | null; weights: number }
    expect(warned.weights).toBe(60)
    expect(warned.warning).toContain('add up to 60')
    const changed = await R.POST(
      req({
        action: 'categories',
        courseId,
        categories: [
          { label: 'Exercises', weight: 40 },
          { label: 'Exam', weight: 60 },
        ],
        actorId: OWNER,
      }),
    )
    const body = (await changed.json()) as {
      warning: string | null
      history: { action: string; detail: string; actorId: string }[]
    }
    expect(body.warning).toBeNull()
    expect(
      body.history.some(
        (row) => row.action === 'weight_changed' && row.detail.includes('60 to 40'),
      ),
    ).toBe(true)
    expect(body.history.every((row) => row.actorId === OWNER)).toBe(true)
    const rule = await R.POST(req({ action: 'missing', courseId, rule: 'zero', actorId: OWNER }))
    expect(await rule.json()).toMatchObject({ missing: 'zero' })
    const bad = await R.POST(req({ action: 'missing', courseId, rule: 'half', actorId: OWNER }))
    expect(bad.status).toBe(400)
  })

  it('refuses overlapping periods', async () => {
    const overlap = await R.POST(
      req({
        action: 'periods',
        courseId,
        periods: [
          { label: 'Term 1', from: 0, to: 100 },
          { label: 'Term 2', from: 50, to: 200 },
        ],
        actorId: OWNER,
      }),
    )
    expect(overlap.status).toBe(409)
    expect(((await overlap.json()) as { error: string }).error).toBe('periods_overlap')
  })
})
