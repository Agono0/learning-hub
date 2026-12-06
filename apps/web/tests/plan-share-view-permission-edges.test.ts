/**
 * The three permission edges of a shared plan, on the public read (spec 19.14 PLN-230, PLN-234).
 *
 * A share link is a credential in a URL, so the questions are what happens after the owner acts:
 *  - a withdrawn link must not come back out of a cache on a page that is already open;
 *  - narrowing the scope must apply to a token that was already issued, without rotating it;
 *  - the shared view must be unable to write, by construction and not by a check it could miss.
 *
 * The headers are the first of those. The plan read answered with none at all, so a browser or an
 * intermediary could keep serving a plan after its link was withdrawn.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { PAYLOAD_KEYS } from '@learning-hub/core/share/plan-view'
import {
  courses,
  createPlanShare,
  examDates,
  getDb,
  lessons,
  rescopePlanShare,
  studyPlans,
  tracks,
  units,
  withdrawPlanShare,
} from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-share-edges-')), 'edges.db')

let viewRoute: typeof import('@/server/handlers/share/plan/view/route')
let owner: TestOwner
let planId = 0

function seedPlan(): number {
  const db = getDb()
  const trackId = db.insert(tracks).values({ title: 'Track' }).returning().all()[0]!.id
  const courseId = db.insert(courses).values({ trackId, title: 'Biology' }).returning().all()[0]!.id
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

const read = (token: string) =>
  viewRoute.GET(
    new Request(`http://localhost:3000/api/share/plan/view?token=${token}&today=2026-12-05`, {
      headers: { host: 'localhost:3000' },
    }),
  )

beforeAll(async () => {
  const { initDb } = await import('@learning-hub/db')
  await initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner()
  viewRoute = await import('@/server/handlers/share/plan/view/route')
  planId = seedPlan()
})

describe('the public plan read', () => {
  it('cannot be cached, indexed or used as a referrer, and says the view is read-only', async () => {
    const made = createPlanShare({ planId, actorId: owner.actorId, visibility: 'link' })
    if (!made.ok) throw new Error(made.refusal)
    const res = await read(made.token)
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(res.headers.get('x-robots-tag')).toContain('noindex')
    expect(res.headers.get('referrer-policy')).toBe('no-referrer')
    const body = await res.json()
    expect(body.readOnly).toBe(true)
    expect(
      Object.keys(body.payload).every((k) => (PAYLOAD_KEYS as readonly string[]).includes(k)),
    ).toBe(true)
  })

  it('a withdrawn link answers the neutral 404 with the same headers, so nothing stale survives', async () => {
    const made = createPlanShare({ planId, actorId: owner.actorId, visibility: 'link' })
    if (!made.ok) throw new Error(made.refusal)
    expect((await read(made.token)).status).toBe(200)
    const withdrawn = withdrawPlanShare({ shareId: made.share.id, actorId: owner.actorId })
    expect(withdrawn.ok).toBe(true)
    const res = await read(made.token)
    expect(res.status).toBe(404)
    expect(res.headers.get('cache-control')).toBe('no-store')
    const body = await res.json()
    expect(body.error).toBe('This link is not available')
    expect(body.code).toBe('not_found')
  })

  it('a narrowed scope applies to the token already issued, and the token still works', async () => {
    const made = createPlanShare({
      planId,
      actorId: owner.actorId,
      visibility: 'link',
      scope: { includeExamDate: true },
    })
    if (!made.ok) throw new Error(made.refusal)
    const before = await (await read(made.token)).json()
    expect(before.payload.examDate).toBeTruthy()
    const rescoped = rescopePlanShare({
      shareId: made.share.id,
      actorId: owner.actorId,
      change: { includeExamDate: false },
    })
    expect(rescoped.ok).toBe(true)
    const after = await (await read(made.token)).json()
    expect(after.payload.examDate).toBeUndefined()
    expect(after.payload.excluded).toBeTruthy()
  })

  it('the shared view has no way to write: the handler answers GET and nothing else', () => {
    expect(Object.keys(viewRoute).sort()).toEqual(['GET'])
  })
})
