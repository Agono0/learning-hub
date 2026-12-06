/**
 * Who is staff of one course, and with what power (LMS-050 to LMS-056).
 *
 * `classroomStaff` in `@/server/classroom` is the one line every classroom route goes through to
 * decide that. It reads a roster row first and maps it through `ROLE_OF_ROSTER`, and only a caller
 * with no roster row falls back to the staff capability, where they are treated as the owner. The
 * second half of that sentence is the part nothing tested: a caller who holds `courses.staff` and
 * no roster row is the owner of every course, so if that line ever changed shape - to a refusal, or
 * to a narrower role - no suite here would have noticed.
 *
 * The roster row is keyed to the paired owner's actor, so the session that holds every capability
 * is judged by its roster row here: a rostered assistant is refused the gradebook the owner's
 * wildcard would otherwise open. That is the seam worth pinning, because it is the one place a
 * rostered person and a capability-holding person can disagree.
 *
 * Refusals are asserted through the route, so the code a client reads is the one tested, and the
 * requests carry real credentials: the owner's session cookie, or an API key minted through
 * `createApiKey`. No scope in `packages/core/src/publicapi/scopes.ts` maps to `courses.staff` -
 * that file has no course entry at all - so a key can only ever be the learner here; the capability
 * itself reaches a principal through the owner's wildcard.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/api'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-classroom-staff-')), 'test.db')

const ORIGIN = 'http://localhost'

let owner: TestOwner
let classroom: typeof import('@/server/classroom')
let gradebook: typeof import('@/server/handlers/curriculum/classroom/gradebook-csv/route')
let overview: typeof import('@/server/handlers/curriculum/classroom/overview/route')
/** A real key for the owner pinned to its own workspace, holding `page:read` and no `courses.staff`. */
let learnerKey: RestrictedKey

/** One course per roster shape, so a row on one course cannot answer for another. */
let coTaught = 0
let assisted = 0
let unrostered = 0

const asOwner = (path: string) => owner.request(path, { method: 'GET' })
const asKey = (path: string) =>
  new Request(new URL(path, ORIGIN), { method: 'GET', headers: learnerKey.headers })

async function refusal(run: () => Promise<unknown>): Promise<ApiError> {
  try {
    await run()
  } catch (error) {
    return error as ApiError
  }
  throw new Error('expected a refusal')
}

beforeAll(async () => {
  const store = await import('@learning-hub/db')
  const roster = await import('@learning-hub/db/repos/course-teachers')
  owner = await makeTestOwner({ origin: ORIGIN })
  const db = store.getDb()
  const track = db
    .insert(store.tracks)
    .values({ title: 'Staff roles' })
    .returning({ id: store.tracks.id })
    .all()[0]!
  let n = 0
  const mkCourse = () => {
    n += 1
    return db
      .insert(store.courses)
      .values({
        trackId: track.id,
        title: `Staff Course ${n}`,
        enrollmentMode: 'open',
        language: 'en',
      })
      .returning({ id: store.courses.id })
      .all()[0]!.id
  }
  coTaught = mkCourse()
  assisted = mkCourse()
  unrostered = mkCourse()
  // Through the repo, so the rows are the ones the roster screen writes.
  const add = (courseId: number, role: 'co_teacher' | 'assistant') => {
    const added = roster.addCourseTeacher(
      {
        courseId,
        teacherId: owner.actorId,
        teacherName: 'Rostered teacher',
        role,
        actorId: owner.actorId,
      },
      1_700_000_000_000,
      db,
    )
    if (!added.ok) throw new Error(`roster seed refused: ${added.code}`)
  }
  add(coTaught, 'co_teacher')
  add(assisted, 'assistant')
  learnerKey = mintRestrictedKey(owner, { scopes: ['page:read'], origin: ORIGIN })
  classroom = await import('@/server/classroom')
  gradebook = await import('@/server/handlers/curriculum/classroom/gradebook-csv/route')
  overview = await import('@/server/handlers/curriculum/classroom/overview/route')
})

describe('a rostered co-teacher', () => {
  it('opens the gradebook, the route that asks for grade', async () => {
    const res = await gradebook.GET(
      asOwner(`/api/curriculum/classroom/gradebook-csv?courseId=${coTaught}`),
    )
    expect(res.status).toBe(200)
  })

  it('is refused the settings power the owner keeps', async () => {
    const err = await refusal(() =>
      classroom.classroomStaff(
        asOwner(`/api/curriculum/classroom/overview?courseId=${coTaught}`),
        coTaught,
        'settings',
      ),
    )
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(403)
    expect(err.code).toBe('role_power')
  })
})

describe('a rostered assistant', () => {
  it('is refused the gradebook, which asks for grade', async () => {
    const res = await gradebook.GET(
      asOwner(`/api/curriculum/classroom/gradebook-csv?courseId=${assisted}`),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'role_power' })
  })

  it('opens the overview, which asks only for draft-grade', async () => {
    const res = await overview.GET(
      asOwner(`/api/curriculum/classroom/overview?courseId=${assisted}`),
    )
    expect(res.status).toBe(200)
  })
})

describe('a caller with no roster row', () => {
  /**
   * The capability gate answers before the roster is read, and on this route it is the only answer
   * a key can get. `not_staff` (`@/server/classroom`, the roster-less branch) is reachable by no
   * credential the app issues at `db4948bae`: `SCOPE_CAPABILITIES` in
   * `packages/core/src/publicapi/scopes.ts` has no course entry at all, so no scope a key can be
   * minted with yields `courses.staff` (`packages/core/src/workspace/capabilities.ts:162` maps
   * `coursesStaff` to it) and `requireKeyHolds` refuses every key at that line with
   * `capability_missing`. A member session never gets that far, because `courseActor` calls
   * `requirePrincipal` without `allowMember` and is refused earlier with `actor_not_owner`, and the
   * owner session holds `*`, which makes a roster-less owner answer `owner` rather than `not_staff`.
   * So this case pins the order, because the order is what a client sees.
   */
  it('is refused by the capability gate before the roster is read', async () => {
    const res = await gradebook.GET(
      asKey(`/api/curriculum/classroom/gradebook-csv?courseId=${unrostered}`),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })

  it('is the owner of the course when the caller holds the staff capability', async () => {
    const res = await gradebook.GET(
      asOwner(`/api/curriculum/classroom/gradebook-csv?courseId=${unrostered}`),
    )
    expect(res.status).toBe(200)
    const settled = await classroom.classroomStaff(
      asOwner(`/api/curriculum/classroom/overview?courseId=${unrostered}`),
      unrostered,
      'settings',
    )
    expect(settled.role).toBe('owner')
  })
})

describe('the role the caller is given', () => {
  it('names the roster role for a rostered caller', async () => {
    const coTeacher = await classroom.classroomStaff(
      asOwner(`/api/curriculum/classroom/overview?courseId=${coTaught}`),
      coTaught,
      'grade',
    )
    expect(coTeacher.role).toBe('co-teacher')
    const assistant = await classroom.classroomStaff(
      asOwner(`/api/curriculum/classroom/overview?courseId=${assisted}`),
      assisted,
      'draft-grade',
    )
    expect(assistant.role).toBe('assistant')
  })
})
