/**
 * POST /api/curriculum/practice authorizes on the card's course, not on a capability.
 *
 * `study.state` used to be the gate, and no member role holds it, so an ordinary learner seat could
 * not answer a card in a course it was enrolled on. With the capability gone the card's course is the
 * whole authorization, and the cases below differ only in that answer. Two cases keep the route what
 * it is: a key is refused before the body is read, and a principal that holds the staff capability
 * but nothing on the card's course is refused, because the write asks the course, not the capability.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Principal } from '@learning-hub/core/auth'
import { cards, courses, decks, enrollments, getDb, lessons, tracks, units } from '@learning-hub/db'
import { courseRoleForWrite } from '@/server/classroom'
import { COURSE_STAFF_CAPABILITY } from '@/server/curriculum-identity'
import { rows } from './helpers/exercise-rows'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-practice-post-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let owner: TestOwner
let enrolled: TestMember
let outsider: TestMember
let key: RestrictedKey
let courseId = 0
let cardId = 0

const refusal = async (res: Response) => {
  const body = (await res.json()) as { code?: string }
  return { status: res.status, code: body.code }
}

/** `pretest` stops before the review pipeline, so a 200 here proves the gate and nothing else. */
const answer = (who: TestOwner) =>
  who.request('/api/curriculum/practice', {
    method: 'POST',
    json: { cardId, answer: true, pretest: true },
  })

const answerWithKey = () =>
  new Request(`${ORIGIN}/api/curriculum/practice`, {
    method: 'POST',
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: JSON.stringify({ cardId, answer: true, pretest: true }),
  })

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  enrolled = await makeTestMember({ origin: ORIGIN })
  outsider = await makeTestMember({ origin: ORIGIN })
  key = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })

  const db = getDb()
  const track = db.insert(tracks).values({ title: 'Art' }).returning().all()[0]!
  const course = db
    .insert(courses)
    .values({ trackId: track.id, title: 'Drawing', slug: 'drawing' })
    .returning()
    .all()[0]!
  courseId = course.id
  const unit = db.insert(units).values({ courseId: course.id, title: 'Line' }).returning().all()[0]!
  const deck = db.insert(decks).values({ name: 'Drawing deck' }).returning().all()[0]!
  cardId = db
    .insert(cards)
    .values({
      deckId: deck.id,
      type: 'exercise',
      due: '2020-01-01T00:00:00.000Z',
      sourceKey: 'lhcf:drawing/line/1',
      content: { exercise: rows.truefalse },
    } as never)
    .returning()
    .all()[0]!.id
  db.insert(lessons)
    .values({
      unitId: unit.id,
      title: 'A line',
      type: 'practice',
      slug: 'line',
      content: { cardIds: [cardId] },
    } as never)
    .run()
  db.insert(enrollments)
    .values({ courseId: course.id, userId: enrolled.actorId, state: 'active' })
    .run()
})

describe('POST /api/curriculum/practice', () => {
  it('answers the install owner', async () => {
    const H = await import('@/server/handlers/curriculum/practice/route')
    const res = await H.POST(answer(owner))
    expect(res.status).toBe(200)
  })

  it('answers an enrolled member seat', async () => {
    const H = await import('@/server/handlers/curriculum/practice/route')
    const res = await H.POST(answer(enrolled))
    expect(res.status).toBe(200)
  })

  it('refuses a member who is not on the card course', async () => {
    const H = await import('@/server/handlers/curriculum/practice/route')
    const res = await H.POST(answer(outsider))
    expect(await refusal(res)).toEqual({ status: 403, code: 'not_on_course' })
  })

  it('refuses an API key, whatever its scopes', async () => {
    const H = await import('@/server/handlers/curriculum/practice/route')
    const res = await H.POST(answerWithKey())
    expect(await refusal(res)).toEqual({ status: 403, code: 'session_required' })
  })

  it('does not read a staff capability as a seat on the card course', () => {
    // The write resolves the role from the course, not from the capability. No scope grants the
    // staff capability to a key and no built-in role holds it, so the principal is built here and
    // handed to the resolver the handler calls: a holder with nothing on this course is refused.
    const staffOnly: Principal = {
      actorId: outsider.actorId,
      workspaceId: outsider.workspaceId,
      capabilities: [COURSE_STAFF_CAPABILITY],
      isOwner: false,
      via: 'session',
    }
    let caught: unknown
    try {
      courseRoleForWrite({ principal: staffOnly, actorId: outsider.actorId }, courseId)
    } catch (err) {
      caught = err
    }
    expect((caught as { status?: number; code?: string } | undefined)?.status).toBe(403)
    expect((caught as { code?: string } | undefined)?.code).toBe('not_on_course')
  })
})
