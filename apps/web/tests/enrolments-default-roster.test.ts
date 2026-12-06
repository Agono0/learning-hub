/**
 * The ordinary course answer carries no roster (#4924).
 *
 * `roster=1` was made staff-only, but the default answer still returned `learners:
 * listCourseEnrolments(id)` to anyone holding `content.read`, which is every key minted for
 * `page:read`. The gate had gone in front of one parameter and the same list was still in the
 * ordinary answer.
 *
 * The roster now follows the same rule in both places: it is course staff work. The role is derived
 * from the verified principal (`courseActor`), never from the request, and a key holds no staff
 * capability, so a key is answered the learner's way. The owner's session still gets the list, which
 * is what keeps the fix from being a lockout.
 *
 * The key is minted for real (`mintRestrictedKey`).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-enrol-roster-')), 'r.db')

let R: typeof import('../src/server/handlers/curriculum/enrolments/route')
let owner: TestOwner
let key: RestrictedKey
let courseId: number

beforeAll(async () => {
  owner = await makeTestOwner()
  key = mintRestrictedKey(owner, { scopes: ['page:read'] })
  const db = await import('@learning-hub/db')
  const store = db.getDb()
  store.delete(db.enrollments).run()
  store.delete(db.courses).run()
  store.delete(db.tracks).run()
  const track = store
    .insert(db.tracks)
    .values({ title: 'Science' })
    .returning({ id: db.tracks.id })
    .all()[0]!
  courseId = store
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Enrolled Course', enrollmentMode: 'open', language: 'en' })
    .returning({ id: db.courses.id })
    .all()[0]!.id
  const { enrolInCourse, publishCourse } = await import('@learning-hub/db/repos/enrollments')
  const published = publishCourse(courseId, Date.now())
  if (!published.ok) throw new Error(`fixture: publish refused ${JSON.stringify(published)}`)
  const enrolled = enrolInCourse({ courseId, userId: owner.actorId }, Date.now())
  if (!enrolled.ok) throw new Error(`fixture: enrol refused ${JSON.stringify(enrolled)}`)
  R = await import('../src/server/handlers/curriculum/enrolments/route')
})

type Body = { ok?: boolean; view?: unknown; learners?: unknown[] }

describe('the ordinary course answer', () => {
  it('carries no roster for a page:read key', async () => {
    const res = await R.GET(
      new Request(`http://localhost:3000/api/curriculum/enrolments?courseId=${courseId}`, {
        headers: key.headers,
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as Body
    expect(body.view).toBeTruthy()
    expect(body.learners).toBeUndefined()
  })

  it('still carries the roster for the owner session', async () => {
    const res = await R.GET(
      owner.request(`/api/curriculum/enrolments?courseId=${courseId}`),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as Body
    expect(Array.isArray(body.learners)).toBe(true)
    expect((body.learners ?? []).length).toBe(1)
  })
})
