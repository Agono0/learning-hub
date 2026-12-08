/**
 * The two discussion reads answer a member session, and only for a course the caller is on.
 *
 * Both asked for `content.read` with no member door, so a member session was refused as an
 * owner-only route before the capability was read at all (#5163). The course check was already there
 * - `discussionViewer` resolves the caller's standing in the course and `inCourse` refuses anyone
 * outside it - so the door is the whole change, and the refusal below proves it still holds.
 *
 * Both reads are in one patch on purpose: they are one screen, and opening one alone leaves a member
 * with the thread readable and the search box refusing them.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { courses, enrollments, getDb, tracks } from '@learning-hub/db'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-discussion-door-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let owner: TestOwner
let enrolled: TestMember
let outsider: TestMember
let courseId = 0

const refusal = async (res: Response) => {
  const body = (await res.json()) as { error?: string }
  return { status: res.status, error: body.error }
}

const thread = (who: TestOwner) => who.request(`/api/curriculum/discussion?courseId=${courseId}`)
const search = (who: TestOwner) =>
  who.request(`/api/curriculum/discussion/search?courseId=${courseId}&q=line`)

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  enrolled = await makeTestMember({ origin: ORIGIN })
  outsider = await makeTestMember({ origin: ORIGIN })
  const db = getDb()
  const track = db.insert(tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = db
    .insert(courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!.id
  db.insert(enrollments)
    .values({ courseId, userId: enrolled.actorId, state: 'active' })
    .run()
})

describe('the discussion reads', () => {
  it('answer an enrolled member seat', async () => {
    const R = await import('@/server/handlers/curriculum/discussion/route')
    const S = await import('@/server/handlers/curriculum/discussion/search/route')
    expect((await R.GET(thread(enrolled))).status).toBe(200)
    expect((await S.GET(search(enrolled))).status).toBe(200)
  })

  it('answer the owner', async () => {
    const R = await import('@/server/handlers/curriculum/discussion/route')
    const S = await import('@/server/handlers/curriculum/discussion/search/route')
    expect((await R.GET(thread(owner))).status).toBe(200)
    expect((await S.GET(search(owner))).status).toBe(200)
  })

  it('still refuse a member who is not on the course', async () => {
    const R = await import('@/server/handlers/curriculum/discussion/route')
    const S = await import('@/server/handlers/curriculum/discussion/search/route')
    expect(await refusal(await R.GET(thread(outsider)))).toEqual({
      status: 403,
      error: 'not-in-course',
    })
    expect(await refusal(await S.GET(search(outsider)))).toEqual({
      status: 403,
      error: 'not-in-course',
    })
  })
})
