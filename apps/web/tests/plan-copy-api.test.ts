/**
 * LIB-1 copy-into-account against a real database (spec 19.14, PLN-232 rules 4 and 5, PLN-237 rule 5).
 *
 * Pins: a copy needs a signed-in account and the owner's allowCopy; a countdown has no plan to copy;
 * the copy holds only what the viewer was allowed to see and carries no share, plan or sharer id;
 * the share's copy total goes up by one and records no identity; a withdrawn or unknown token is the
 * same 404 as the view route.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  addPageWorkspaceMember,
  issueMemberSession,
  createPageWorkspace,
  courses,
  examDates,
  getDb,
  lessons,
  planCopies,
  planShareInvites,
  planShares,
  studyPlans,
  tracks,
  units,
} from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-plan-copy-')), 'plan-copy.db')

const ORIGIN = 'http://localhost:3000'

let planRoute: typeof import('@/server/handlers/share/plan/route')
let withdrawRoute: typeof import('@/server/handlers/share/plan/withdraw/route')
let copyRoute: typeof import('@/server/handlers/share/plan/copy/route')
let owner: TestOwner

function seedPlan(): number {
  const db = getDb()
  const trackId = db.insert(tracks).values({ title: 'Track' }).returning().all()[0]!.id
  const courseId = db.insert(courses).values({ trackId, title: 'Biology' }).returning().all()[0]!.id
  const unitId = db.insert(units).values({ courseId, title: 'Cells' }).returning().all()[0]!.id
  db.insert(lessons).values({ unitId, title: 'Membranes' }).run()
  db.insert(examDates).values({ courseId, title: 'Midterm', date: '2027-03-01' }).run()
  return db
    .insert(studyPlans)
    .values({
      weeklyMinutes: 300,
      restDay: 6,
      plan: {
        weeks: 4,
        weeklyMinutes: 300,
        restDay: 6,
        blocks: [{ day: 0, minutes: 60, courseId, label: 'Biology' }],
      } as never,
    })
    .returning()
    .all()[0]!.id
}

async function share(body: Record<string, unknown>): Promise<{ token: string; id: string }> {
  const res = await planRoute.POST(owner.request('/api/share/plan', { method: 'POST', json: body }))
  const json = (await res.json()) as { token: string }
  const row = getDb().select().from(planShares).all()[0]!
  return { token: json.token, id: row.id }
}

const copy = (token: string, signedIn = true) => {
  const req = owner.request('/api/share/plan/copy', {
    method: 'POST',
    json: { token, today: '2027-02-01' },
  })
  if (!signedIn) req.headers.delete('cookie')
  return copyRoute.POST(req)
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  planRoute = await import('@/server/handlers/share/plan/route')
  withdrawRoute = await import('@/server/handlers/share/plan/withdraw/route')
  copyRoute = await import('@/server/handlers/share/plan/copy/route')
})

beforeEach(() => {
  const db = getDb()
  db.delete(planCopies).run()
  db.delete(planShareInvites).run()
  db.delete(planShares).run()
  db.delete(studyPlans).run()
  db.delete(examDates).run()
  db.delete(lessons).run()
  db.delete(units).run()
  db.delete(courses).run()
  db.delete(tracks).run()
})

describe('POST /api/share/plan/copy', () => {
  it('needs a signed-in account', async () => {
    const planId = seedPlan()
    const { token } = await share({ planId, mode: 'plan', allowCopy: true })
    expect((await copy(token, false)).status).toBe(401)
    expect(getDb().select().from(planCopies).all()).toHaveLength(0)
  })

  it('refuses when the owner did not allow copying, and stores nothing', async () => {
    const planId = seedPlan()
    const { token } = await share({ planId, mode: 'plan' })
    const res = await copy(token)
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code: string }).code).toBe('copy_off')
    expect(getDb().select().from(planCopies).all()).toHaveLength(0)
  })

  it('refuses a countdown: it has no plan to copy', async () => {
    const planId = seedPlan()
    const { token } = await share({ planId, mode: 'countdown', allowCopy: true })
    const res = await copy(token)
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code: string }).code).toBe('countdown_has_no_plan')
  })

  it('copies only what the viewer could see, with no link back to the share', async () => {
    const planId = seedPlan()
    const { token, id } = await share({ planId, mode: 'plan', allowCopy: true })
    const res = await copy(token)
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      plan: {
        id: string
        ownerId: string
        title: string
        blocks: unknown[]
        examDate: string | null
      }
    }
    expect(body.plan.ownerId).toBe(owner.actorId)
    expect(body.plan.title).toBe('Biology')
    // Targets and the exam date are off by default, so the copy does not hold them either.
    expect(body.plan.blocks).toEqual([{ title: 'Biology', dailyTarget: null }])
    expect(body.plan.examDate).toBeNull()
    const stored = getDb().select().from(planCopies).all()
    expect(stored).toHaveLength(1)
    const text = JSON.stringify(stored[0])
    expect(text).not.toContain(id)
    expect(text).not.toContain(String(planId) + '"')
    expect(Object.keys(stored[0]!).sort()).toEqual(
      ['blocks', 'courseName', 'createdAt', 'examDate', 'id', 'ownerId', 'title'].sort(),
    )
  })

  it('counts the copy on the share as one total with no identity', async () => {
    const planId = seedPlan()
    const { token } = await share({ planId, mode: 'plan', allowCopy: true })
    await copy(token)
    await copy(token)
    expect(getDb().select().from(planShares).all()[0]!.copyCount).toBe(2)
    expect(getDb().select().from(planCopies).all()).toHaveLength(2)
  })

  it('answers 404 for an unknown token and for a withdrawn share', async () => {
    expect((await copy('never-issued-token')).status).toBe(404)
    const planId = seedPlan()
    const { token, id } = await share({ planId, mode: 'plan', allowCopy: true })
    await withdrawRoute.POST(
      owner.request('/api/share/plan/withdraw', { method: 'POST', json: { shareId: id } }),
    )
    expect((await copy(token)).status).toBe(404)
    expect(getDb().select().from(planCopies).all()).toHaveLength(0)
  })
})

describe('GET /api/share/plan/copy', () => {
  it('lists the plans this account copied, newest first', async () => {
    const planId = seedPlan()
    const { token } = await share({ planId, mode: 'plan', allowCopy: true })
    await copy(token)
    const res = await copyRoute.GET(owner.request('/api/share/plan/copy'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { plans: { title: string }[] }
    expect(body.plans.map((p) => p.title)).toEqual(['Biology'])
  })
})

it('a seated member lists only their own plan copies, while copy POST stays owner-only', async () => {
  const db = getDb()
  const workspaceId = createPageWorkspace('Copies').id
  const memberId = 'member-plan-copy'
  addPageWorkspaceMember({ workspaceId, principalId: memberId, role: 'viewer' })
  const token = issueMemberSession({ workspaceId, principalId: memberId }).token
  const planId = seedPlan()
  const shared = await share({ planId, mode: 'plan', allowCopy: true })
  await copy(shared.token)
  db.update(planCopies).set({ ownerId: memberId }).run()
  await copy(shared.token)
  const req = (method = 'GET') => new Request(`${ORIGIN}/api/share/plan/copy`, { method, headers: { cookie: `lh_session=${encodeURIComponent(token)}`, host: 'localhost:3000', 'sec-fetch-site': 'same-origin' } })
  const res = await copyRoute.GET(req())
  expect(res.status).toBe(200)
  const result = await res.json()
  expect(result.plans).toHaveLength(1)
  expect(result.plans[0].ownerId).toBe(memberId)
  expect((await copyRoute.POST(req('POST'))).status).toBe(403)
})
