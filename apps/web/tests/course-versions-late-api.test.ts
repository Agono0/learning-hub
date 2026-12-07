/** Versions, grading, reopening, extensions and the late policy through the handlers. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-verapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const OWNER = await (await import('./helpers/owner-auth')).testOwnerId()

let S: typeof import('../src/server/handlers/curriculum/submissions/route')
let A: typeof import('../src/server/handlers/curriculum/assignments/route')
let courseId = 0
const DUE = Date.now() + 3_600_000
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  const { getDb } = await import('@learning-hub/db')
  const db = getDb()
  const schema = await import('@learning-hub/db')
  db.delete(schema.extensions).run()
  db.delete(schema.submissionReopens).run()
  db.delete(schema.submissions).run()
  db.delete(schema.assignments).run()
  db.delete(schema.courses).run()
  db.delete(schema.tracks).run()
  const track = db
    .insert(schema.tracks)
    .values({ title: 'Chem' })
    .returning({ id: schema.tracks.id })
    .all()[0]!
  courseId = db
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Bonds' })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
  S = await import('../src/server/handlers/curriculum/submissions/route')
  A = await import('../src/server/handlers/curriculum/assignments/route')
})

/** Each test gets its own course, because the late policy is per course and locks on first work. */
const newCourse = async () => {
  const { getDb } = await import('@learning-hub/db')
  const schema = await import('@learning-hub/db')
  const db = getDb()
  const track = db
    .insert(schema.tracks)
    .values({ title: `T${Math.random().toString(36).slice(2, 8)}` })
    .returning({ id: schema.tracks.id })
    .all()[0]!
  courseId = db
    .insert(schema.courses)
    .values({ trackId: track.id, title: `C${Math.random().toString(36).slice(2, 8)}` })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
  // Work is handed in by a learner of the course, so the account these requests act as is enrolled
  // in every course this suite makes. Without the row the submission is refused, not filed.
  db.insert(schema.enrollments)
    .values({ courseId, userId: OWNER, state: 'active', enrolledAt: Date.now() })
    .run()
  return courseId
}

const makeAssignment = async (dueAt = DUE) => {
  const created = await A.POST(
    req({
      action: 'create',
      courseId,
      title: 'Lab report',
      dueAt,
      zone: 'Africa/Cairo',
      pointsMax: 20,
      publish: true,
    }),
  )
  return ((await created.json()) as { id: number }).id
}

describe('versions', () => {
  it('numbers each submission, shows them to the learner and grades a stated one', async () => {
    await newCourse()
    const id = await makeAssignment()
    await S.POST(req({ action: 'submit', assignmentId: id, text: 'first' }))
    await S.POST(req({ action: 'submit', assignmentId: id, text: 'second' }))
    const view = (await (await S.GET(new Request(`http://x/api?assignmentId=${id}`))).json()) as {
      versions: { versionNo: number; graded: boolean; id: number }[]
    }
    expect(view.versions.map((v) => v.versionNo)).toEqual([1, 2])
    expect(view.versions.filter((v) => v.graded)).toHaveLength(1)
    const third = await S.POST(req({ action: 'submit', assignmentId: id, text: 'third' }))
    expect(third.status).toBe(409)
    expect(((await third.json()) as { error: string }).error).toBe('limit_reached')

    const graded = await A.POST(
      req({ action: 'grade', assignmentId: id, submissionId: view.versions[0]!.id }),
    )
    expect(graded.status).toBe(200)
    const teacher = (await (
      await A.GET(new Request(`http://x/api?submissionsFor=${id}`))
    ).json()) as { gradedId: number; submissions: { graded: boolean }[] }
    expect(teacher.gradedId).toBe(view.versions[0]!.id)
    const closed = await S.POST(req({ action: 'submit', assignmentId: id, text: 'again' }))
    expect(((await closed.json()) as { error: string }).error).toBe('grade_closed')
    expect((await A.POST(req({ action: 'reopen', assignmentId: id }))).status).toBe(200)
    expect((await S.POST(req({ action: 'submit', assignmentId: id, text: 'again' }))).status).toBe(
      200,
    )
  })
})

describe('the late policy', () => {
  it('is stated before the deadline, applied as a deduction, then locked', async () => {
    await newCourse()
    const id = await makeAssignment()
    expect(
      (
        await A.POST(
          req({ action: 'latePolicy', courseId, kind: 'deduct_per_day', deductionPerDay: 2 }),
        )
      ).status,
    ).toBe(200)
    const shown = (await (await A.GET(new Request(`http://x/api?id=${id}`))).json()) as {
      latePolicy: { kind: string; line: string; locked: boolean }
    }
    expect(shown.latePolicy.kind).toBe('deduct_per_day')
    expect(shown.latePolicy.line).toContain('points')
    expect(shown.latePolicy.locked).toBe(false)

    const onTime = await S.POST(req({ action: 'submit', assignmentId: id, text: 'my work' }))
    expect(onTime.status).toBe(200)
    const body = (await onTime.json()) as {
      late: { accepted: boolean }
      submission: { versionNo: number }
    }
    expect(body.late.accepted).toBe(true)
    expect(body.submission.versionNo).toBe(1)

    const locked = await A.POST(req({ action: 'latePolicy', courseId, kind: 'none' }))
    expect(locked.status).toBe(409)
    expect(((await locked.json()) as { error: string }).error).toBe('policy_locked')
  })

  it('refuses past a cut off and accepts after an extension', async () => {
    await newCourse()
    const past = Date.now() - 3_600_000
    const id = await makeAssignment(past)
    const S2 = S
    await A.POST(
      req({ action: 'latePolicy', courseId, kind: 'cutoff', cutoffAt: Date.now() - 60_000 }),
    )
    const refused = await S2.POST(req({ action: 'submit', assignmentId: id, text: 'too late' }))
    expect(refused.status).toBe(409)
    expect(((await refused.json()) as { error: string }).error).toBe('cutoff')
    expect(
      (
        await A.POST(
          req({
            action: 'extension',
            assignmentId: id,
            userId: OWNER,
            newDueAt: DUE + 7 * 86_400_000,
            grantedBy: OWNER,
          }),
        )
      ).status,
    ).toBe(200)
    expect(
      (await S2.POST(req({ action: 'submit', assignmentId: id, text: 'in time' }))).status,
    ).toBe(200)
  })
})
