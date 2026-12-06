/**
 * A learner's own view of a course, and nothing else.
 *
 * `GET /api/curriculum/enrolments?courseId=` answers the caller's own enrolment view. The handler's
 * own comment says a learner "reads their own view below and never the list of everybody else", and
 * the roster branch above it is staff-only; the learner branch then returned the roster anyway.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-enrol-roster-')), 'e.db')

let owner: TestOwner
let courseId = 0
let ENROL: typeof import('../src/server/handlers/curriculum/enrolments/route')

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  ENROL = await import('../src/server/handlers/curriculum/enrolments/route')
  owner = await makeTestOwner()

  // A published course the caller is enrolled in, so the handler reaches its own view branch.
  const trackId = db.getDb().insert(db.tracks).values({ title: 'Track' }).returning().all()[0]!.id
  courseId = db
    .getDb()
    .insert(db.courses)
    .values({ trackId, title: 'Biology', publishedAt: Date.now() })
    .returning()
    .all()[0]!.id
  db.enrolInCourse({ courseId, userId: owner.actorId }, Date.now())
  // Somebody else on the same course, so the roster the learner branch returns is not empty.
  db.enrolInCourse({ courseId, userId: 'u-other-learner' }, Date.now())
})

type Body = { ok: boolean; view?: unknown; learners?: unknown }

describe('GET /api/curriculum/enrolments?courseId=', () => {
  it('answers the caller their own view without the course roster', async () => {
    const res = await ENROL.GET(owner.request(`/api/curriculum/enrolments?courseId=${courseId}`))
    const body = (await res.json()) as Body
    expect(body.learners).toBeUndefined()
  })

  it('still answers the roster on the staff branch', async () => {
    const res = await ENROL.GET(
      owner.request(`/api/curriculum/enrolments?courseId=${courseId}&roster=1`),
    )
    const body = (await res.json()) as Body
    expect(Array.isArray(body.learners)).toBe(true)
  })
})
