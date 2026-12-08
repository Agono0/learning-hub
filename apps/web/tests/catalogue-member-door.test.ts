/**
 * GET /api/curriculum/courses/catalogue answers a member session.
 *
 * The route asked for `content.read` with no member door, so a member session was refused as an
 * owner-only route before the capability was read at all (#5163). A catalogue names no course: it
 * lists every course the install holds and its payload carries no learner identifier, so there is no
 * course role to resolve and the door is the whole change. The second case holds the route to the
 * claim its own header makes - no learner identifier in the response.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { courses, getDb, tracks } from '@learning-hub/db'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-catalogue-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let owner: TestOwner
let member: TestMember
let courseId = 0

const catalogue = (who: TestOwner) => who.request('/api/curriculum/courses/catalogue')

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  member = await makeTestMember({ origin: ORIGIN })
  const db = getDb()
  const track = db.insert(tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = db
    .insert(courses)
    .values({ trackId: track.id, title: 'Drawing', language: 'en' })
    .returning()
    .all()[0]!.id
})

describe('GET /api/curriculum/courses/catalogue', () => {
  it('answers a member session with the catalogue', async () => {
    const H = await import('@/server/handlers/curriculum/courses/catalogue/route')
    const res = await H.GET(catalogue(member))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { courses: { id: number }[] }
    expect(body.courses.map((c) => c.id)).toContain(courseId)
  })

  it('carries no learner identifier, for a member or for the owner', async () => {
    const H = await import('@/server/handlers/curriculum/courses/catalogue/route')
    for (const who of [member, owner]) {
      const body = (await (await H.GET(catalogue(who))).json()) as Record<string, unknown>
      const text = JSON.stringify(body)
      expect(text).not.toContain(who.actorId)
    }
  })
})
