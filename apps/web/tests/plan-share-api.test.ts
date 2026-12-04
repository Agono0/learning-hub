/**
 * The plan-share routes against a real database (spec 19.14, PLN-230 to PLN-237).
 *
 * This suite runs the migrations for real (`makeTestOwner` on a temp file, the same path a fresh
 * install takes), because the point of these routes is that the rules in `@learning-hub/core/share`
 * and the rows in `plan_shares` agree: what the owner creates is what the visitor can open, and what
 * the owner withdraws is dead for good.
 *
 * It pins the four facts that make sharing that leaves the device safe to build:
 *  - the token is never stored, so a leaked table cannot be turned back into a link;
 *  - a withdrawn share and an unknown token answer the same 404;
 *  - an invite-only share answers 404 to a stranger and to the wrong account, and 200 only to the
 *    named handle after it accepted;
 *  - the payload carries only the fields the owner allowed, and a countdown carries no titles.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  courses,
  examDates,
  getDb,
  lessons,
  planShareInvites,
  planShares,
  studyPlans,
  tracks,
  units,
} from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-plan-share-')), 'plan-share.db')

const ORIGIN = 'http://localhost:3000'

let planRoute: typeof import('@/server/handlers/share/plan/route')
let withdrawRoute: typeof import('@/server/handlers/share/plan/withdraw/route')
let inviteRoute: typeof import('@/server/handlers/share/plan/invite/route')
let acceptRoute: typeof import('@/server/handlers/share/plan/invite/accept/route')
let viewRoute: typeof import('@/server/handlers/share/plan/view/route')
let owner: TestOwner
let courseId = 0

/** One saved weekly plan over one course with one finished lesson, so every number is real. */
function seedPlan(): number {
  const db = getDb()
  const trackId = db.insert(tracks).values({ title: 'Track' }).returning().all()[0]!.id
  courseId = db.insert(courses).values({ trackId, title: 'Biology' }).returning().all()[0]!.id
  const unitId = db.insert(units).values({ courseId, title: 'Cells' }).returning().all()[0]!.id
  db.insert(lessons)
    .values({ unitId, title: 'Membranes', completedAt: '2026-12-01T10:00:00.000Z' })
    .run()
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

const createShare = async (
  body: Record<string, unknown>,
): Promise<{ status: number; json: Record<string, unknown> }> => {
  const res = await planRoute.POST(owner.request('/api/share/plan', { method: 'POST', json: body }))
  return { status: res.status, json: (await res.json()) as Record<string, unknown> }
}

const view = async (token: string, init: RequestInit = {}) => {
  const req = owner.request(
    `/api/share/plan/view?token=${encodeURIComponent(token)}&today=2027-02-01`,
    init,
  )
  // The viewer route is public: drop the session cookie unless a case asks for it.
  if (!init.headers) req.headers.delete('cookie')
  return viewRoute.GET(req)
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  planRoute = await import('@/server/handlers/share/plan/route')
  withdrawRoute = await import('@/server/handlers/share/plan/withdraw/route')
  inviteRoute = await import('@/server/handlers/share/plan/invite/route')
  acceptRoute = await import('@/server/handlers/share/plan/invite/accept/route')
  viewRoute = await import('@/server/handlers/share/plan/view/route')
})

beforeEach(() => {
  const db = getDb()
  db.delete(planShareInvites).run()
  db.delete(planShares).run()
  db.delete(studyPlans).run()
  db.delete(examDates).run()
  db.delete(lessons).run()
  db.delete(units).run()
  db.delete(courses).run()
  db.delete(tracks).run()
})

describe('POST /api/share/plan', () => {
  it('refuses a caller with no credential, before it reads a body', async () => {
    const res = await planRoute.POST(
      new Request(`${ORIGIN}/api/share/plan`, { method: 'POST', body: '{}' }),
    )
    expect(res.status).toBe(401)
  })

  it('answers 404 when there is no saved plan to share', async () => {
    const { status, json } = await createShare({ planId: 999 })
    expect(status).toBe(404)
    expect(json.code).toBe('plan_not_found')
  })

  it('mints a link and never stores the token itself', async () => {
    const planId = seedPlan()
    const { status, json } = await createShare({ planId, mode: 'plan' })
    expect(status).toBe(201)
    const token = String(json.token)
    expect(token.length).toBeGreaterThanOrEqual(32)

    const row = getDb().select().from(planShares).all()[0]!
    expect(row.tokenHash).not.toBe(token)
    expect(row.tokenHash).toMatch(/^[0-9a-f]{64}$/)
    expect(JSON.stringify(row)).not.toContain(token)
  })

  it('lists the share with the scope the screen shows before anything exists', async () => {
    const planId = seedPlan()
    await createShare({ planId, mode: 'plan' })
    const res = await planRoute.GET(owner.request('/api/share/plan'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      planId: number | null
      shares: { included: string[]; excluded: string[]; active: boolean; empty: boolean }[]
    }
    expect(body.planId).toBe(planId)
    expect(body.shares).toHaveLength(1)
    expect(body.shares[0]!.included).toContain('blockTitles')
    // The two fields that are off by default are named as left out, not silently missing.
    expect(body.shares[0]!.excluded).toContain('examDate')
    expect(body.shares[0]!.excluded).toContain('dayTargets')
    expect(body.shares[0]!.active).toBe(true)
    expect(body.shares[0]!.empty).toBe(true)
  })
})

describe('GET /api/share/plan/view', () => {
  it('answers 404 for a token that was never issued', async () => {
    const res = await view('not-a-real-token')
    expect(res.status).toBe(404)
    expect(((await res.json()) as { code: string }).code).toBe('not_found')
  })

  it('shows the plan to an anonymous reader, with the numbers the owner sees', async () => {
    const planId = seedPlan()
    const { json } = await createShare({ planId, mode: 'plan' })
    const res = await view(String(json.token))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      readOnly: boolean
      payload: {
        mode: string
        title?: string
        blocks?: { title: string; dailyTarget?: number }[]
        completion?: { done: number; total: number }
        examDate?: string
        excluded: string[]
      }
    }
    expect(body.readOnly).toBe(true)
    expect(body.payload.mode).toBe('plan')
    expect(body.payload.title).toBe('Biology')
    // Targets are off by default (PLN-232 rule 3), so the block arrives with its title only.
    expect(body.payload.blocks).toEqual([{ title: 'Biology' }])
    expect(body.payload.completion).toEqual({ done: 1, total: 1 })
    // The exam date is off by default, so it is absent from the payload entirely.
    expect(body.payload.examDate).toBeUndefined()
    expect(body.payload.excluded).toContain('examDate')
  })

  it('carries the per-day target only when the owner included the targets', async () => {
    const planId = seedPlan()
    const { json } = await createShare({ planId, mode: 'plan', includeTargets: true })
    const res = await view(String(json.token))
    const body = (await res.json()) as {
      payload: { blocks?: { title: string; dailyTarget?: number }[] }
    }
    // 60 minutes a week over 6 study days is a 10 minute day, not a relabelled weekly figure.
    expect(body.payload.blocks).toEqual([{ title: 'Biology', dailyTarget: 10 }])
  })

  it('carries the exam date and the days remaining only when the owner included it', async () => {
    const planId = seedPlan()
    const { json } = await createShare({ planId, mode: 'plan', includeExamDate: true })
    const res = await view(String(json.token))
    const body = (await res.json()) as { payload: { examDate?: string; daysRemaining?: number } }
    expect(body.payload.examDate).toBe('2027-03-01')
    expect(body.payload.daysRemaining).toBe(28)
  })

  it('shows a countdown with coverage and no titles at all', async () => {
    const planId = seedPlan()
    const { json } = await createShare({
      planId,
      mode: 'countdown',
      includeExamDate: false,
    })
    const res = await view(String(json.token))
    const body = (await res.json()) as {
      payload: {
        mode: string
        title?: string
        blocks?: unknown
        completion?: unknown
        coverage?: { percent: number | null }
        notes: string[]
      }
    }
    expect(body.payload.mode).toBe('countdown')
    expect(body.payload.title).toBeUndefined()
    expect(body.payload.blocks).toBeUndefined()
    expect(body.payload.completion).toBeUndefined()
    expect(body.payload.coverage).toEqual({ percent: 100, covered: 1, total: 1 })
    expect(body.payload.notes).toContain('coverageNotPrediction')
  })
})

describe('withdrawing', () => {
  it('kills the link, and a second withdrawal keeps the first time', async () => {
    const planId = seedPlan()
    const { json } = await createShare({ planId })
    const shareId = String(json.id)
    const token = String(json.token)

    const first = await withdrawRoute.POST(
      owner.request('/api/share/plan/withdraw', { method: 'POST', json: { shareId } }),
    )
    expect(first.status).toBe(200)
    const firstBody = (await first.json()) as { changed: boolean; revokedAt: number }
    expect(firstBody.changed).toBe(true)

    const second = await withdrawRoute.POST(
      owner.request('/api/share/plan/withdraw', { method: 'POST', json: { shareId } }),
    )
    const secondBody = (await second.json()) as { changed: boolean; revokedAt: number }
    expect(secondBody.changed).toBe(false)
    expect(secondBody.revokedAt).toBe(firstBody.revokedAt)

    // A withdrawn link and an unknown one answer the same thing.
    expect((await view(token)).status).toBe(404)
  })

  it('keeps the token hash reserved, so the same token can never be reissued', async () => {
    const planId = seedPlan()
    const { json } = await createShare({ planId })
    const shareId = String(json.id)
    await withdrawRoute.POST(
      owner.request('/api/share/plan/withdraw', { method: 'POST', json: { shareId } }),
    )
    const row = getDb().select().from(planShares).all()[0]!
    expect(row.revokedAt).not.toBeNull()
    expect(row.revokedReason).toBe('owner')
    expect(row.tokenHash).toMatch(/^[0-9a-f]{64}$/)
  })
})

describe('invite-only shares', () => {
  it('answers 404 to a stranger even with the link', async () => {
    const planId = seedPlan()
    const { json } = await createShare({ planId, visibility: 'invite' })
    const res = await view(String(json.token))
    expect(res.status).toBe(404)
  })

  it('opens only for the named handle after it accepts', async () => {
    const planId = seedPlan()
    const { json } = await createShare({ planId, visibility: 'invite' })
    const shareId = String(json.id)

    const handleRes = await planRoute.GET(owner.request('/api/share/plan'))
    const { handle } = (await handleRes.json()) as { handle: string }

    const created = await inviteRoute.POST(
      owner.request('/api/share/plan/invite', {
        method: 'POST',
        json: { shareId, handle, confirmedResolvedName: true },
      }),
    )
    expect(created.status).toBe(201)
    const inviteId = String(((await created.json()) as { id: string }).id)

    // Before acceptance the link is still closed to the named account.
    expect((await view(String(json.token), { headers: { cookie: owner.cookie } })).status).toBe(404)

    const accepted = await acceptRoute.POST(
      owner.request('/api/share/plan/invite/accept', { method: 'POST', json: { inviteId } }),
    )
    expect(accepted.status).toBe(200)

    const opened = await view(String(json.token), { headers: { cookie: owner.cookie } })
    expect(opened.status).toBe(200)
  })

  it('refuses an invite whose handle is not this account', async () => {
    const planId = seedPlan()
    const { json } = await createShare({ planId, visibility: 'invite' })
    const shareId = String(json.id)
    const created = await inviteRoute.POST(
      owner.request('/api/share/plan/invite', {
        method: 'POST',
        json: { shareId, handle: 'someone-else', confirmedResolvedName: true },
      }),
    )
    const inviteId = String(((await created.json()) as { id: string }).id)
    const res = await acceptRoute.POST(
      owner.request('/api/share/plan/invite/accept', { method: 'POST', json: { inviteId } }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code: string }).code).toBe('wrong-account')
  })

  it('refuses an invite after its seven days are up', async () => {
    const planId = seedPlan()
    const { json } = await createShare({ planId, visibility: 'invite' })
    const shareId = String(json.id)
    const handleRes = await planRoute.GET(owner.request('/api/share/plan'))
    const { handle } = (await handleRes.json()) as { handle: string }
    const created = await inviteRoute.POST(
      owner.request('/api/share/plan/invite', {
        method: 'POST',
        json: { shareId, handle, confirmedResolvedName: true },
      }),
    )
    const inviteId = String(((await created.json()) as { id: string }).id)
    // Move the expiry into the past rather than waiting a week.
    const db = getDb()
    db.update(planShareInvites)
      .set({ expiresAt: Date.now() - 1_000 })
      .where(eq(planShareInvites.id, inviteId))
      .run()
    const res = await acceptRoute.POST(
      owner.request('/api/share/plan/invite/accept', { method: 'POST', json: { inviteId } }),
    )
    expect(res.status).toBe(409)
    expect(((await res.json()) as { code: string }).code).toBe('not-pending')
  })

  it('refuses an invite on a share that does not name a person', async () => {
    const planId = seedPlan()
    const { json } = await createShare({ planId, visibility: 'link' })
    const res = await inviteRoute.POST(
      owner.request('/api/share/plan/invite', {
        method: 'POST',
        json: { shareId: String(json.id), handle: 'anyone', confirmedResolvedName: true },
      }),
    )
    expect(res.status).toBe(409)
    expect(((await res.json()) as { code: string }).code).toBe('share-not-invite')
  })
})
