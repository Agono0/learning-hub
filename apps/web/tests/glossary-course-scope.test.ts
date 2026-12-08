/**
 * GET /api/curriculum/glossary?courseId= answers only for a caller who is on that course.
 *
 * The route asks `content.read`, which is not course-scoped: it says the caller may read content
 * somewhere, never on which course. Without a check on the course itself any account that could read
 * content at all read every course's glossary by asking for its id. The three cases below differ
 * only in what the course says about the caller.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { courses, enrollments, getDb, lessons, tracks, units } from '@learning-hub/db'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-glossary-scope-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let owner: TestOwner
let enrolled: TestMember
let outsider: TestMember
let courseId = 0

const glossary = (who: TestOwner, id: number) =>
  who.request(`/api/curriculum/glossary?courseId=${id}`)

const refusal = async (res: Response) => {
  const body = (await res.json()) as { code?: string }
  return { status: res.status, code: body.code }
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  enrolled = await makeTestMember({ origin: ORIGIN })
  outsider = await makeTestMember({ origin: ORIGIN })

  const db = getDb()
  const track = db.insert(tracks).values({ title: 'Art' }).returning().all()[0]!
  const course = db
    .insert(courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!
  courseId = course.id
  const unit = db.insert(units).values({ courseId, title: 'Line' }).returning().all()[0]!
  db.insert(lessons)
    .values({
      unitId: unit.id,
      title: 'A line',
      content: { keyTerms: [{ term: 'contour', definition: 'the outline of a form' }] },
    })
    .run()
  db.insert(enrollments).values({ courseId, userId: enrolled.actorId, state: 'active' }).run()
})

describe('GET /api/curriculum/glossary', () => {
  it('answers the owner, who is staff on every course', async () => {
    const H = await import('@/server/handlers/curriculum/glossary/route')
    const res = await H.GET(glossary(owner, courseId))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { entries: { term: string }[] }
    expect(body.entries.map((e) => e.term)).toContain('contour')
  })

  it('answers an enrolled member', async () => {
    const H = await import('@/server/handlers/curriculum/glossary/route')
    const res = await H.GET(glossary(enrolled, courseId))
    expect(res.status).toBe(200)
  })

  it('refuses a member who is not on the course', async () => {
    const H = await import('@/server/handlers/curriculum/glossary/route')
    const res = await H.GET(glossary(outsider, courseId))
    // Its own code, and not a 404: the course exists, the caller simply is not on it, and a suite
    // that accepted "not 200" would pass with no check in the handler at all.
    expect(await refusal(res)).toEqual({ status: 403, code: 'not_on_course' })
  })
})
