/**
 * GET /api/curriculum/courses answers a member session.
 *
 * The route asked for `content.read` with no member door, so a member session was refused as an
 * owner-only route before the capability was read at all (#5163). This request names no course - it
 * lists every course with the caller's own progress, read by actor id - so there is no course role to
 * resolve and the door is the whole change. The second case checks that the progress it returns is
 * the caller's: the other seat's actor id never appears in the payload.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { courses, enrollments, getDb, tracks } from '@learning-hub/db'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-courses-list-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let owner: TestOwner
let enrolled: TestMember
let other: TestMember
let courseId = 0

const list = (who: TestOwner) => who.request('/api/curriculum/courses')

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  enrolled = await makeTestMember({ origin: ORIGIN })
  other = await makeTestMember({ origin: ORIGIN })
  const db = getDb()
  const track = db.insert(tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = db
    .insert(courses)
    .values({ trackId: track.id, title: 'Drawing', language: 'en' })
    .returning()
    .all()[0]!.id
  db.insert(enrollments).values({ courseId, userId: enrolled.actorId, state: 'active' }).run()
})

describe('GET /api/curriculum/courses', () => {
  it('answers a member session with the course list', async () => {
    const H = await import('@/server/handlers/curriculum/courses/route')
    const res = await H.GET(list(enrolled))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { courses: { id: number }[] }
    expect(body.courses.map((c) => c.id)).toContain(courseId)
  })

  it('answers the owner too, and never carries the other seat', async () => {
    const H = await import('@/server/handlers/curriculum/courses/route')
    for (const who of [owner, other]) {
      const res = await H.GET(list(who))
      expect(res.status).toBe(200)
      const text = JSON.stringify(await res.json())
      for (const notMe of [owner, enrolled, other]) {
        if (notMe.actorId !== who.actorId) expect(text).not.toContain(notMe.actorId)
      }
    }
  })
})
