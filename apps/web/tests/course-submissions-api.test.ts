/** /api/curriculum/submissions through the handler: submit, the caps, the receipt, the late mark. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-subapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/submissions/route')
let A: typeof import('../src/server/handlers/curriculum/assignments/route')
let courseId = 0
const DUE = Date.now() + 3_600_000
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const post = (path: string, body: unknown) =>
  R.POST(
    new Request(`http://x/api${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

beforeAll(async () => {
  const { getDb } = await import('@learning-hub/db')
  const S = await import('@learning-hub/db')
  const db = getDb()
  db.delete(S.submissions).run()
  db.delete(S.assignments).run()
  db.delete(S.courses).run()
  db.delete(S.tracks).run()
  const track = db
    .insert(S.tracks)
    .values({ title: 'Music' })
    .returning({ id: S.tracks.id })
    .all()[0]!
  courseId = db
    .insert(S.courses)
    .values({ trackId: track.id, title: 'Theory' })
    .returning({ id: S.courses.id })
    .all()[0]!.id
  // The work belongs to the course and only its learners hand it in: the account these requests act
  // as is enrolled here, the way the enrolment route would enrol it.
  const owner = await (await import('./helpers/owner-auth')).testOwnerId()
  db.insert(S.enrollments)
    .values({ courseId, userId: owner, state: 'active', enrolledAt: Date.now() })
    .run()
  R = await import('../src/server/handlers/curriculum/submissions/route')
  A = await import('../src/server/handlers/curriculum/assignments/route')
})

const makeAssignment = async (dueAt = DUE) => {
  const created = await A.POST(
    req({
      action: 'create',
      courseId,
      title: 'Harmony',
      dueAt,
      zone: 'Africa/Cairo',
      pointsMax: 20,
      publish: true,
    }),
  )
  return ((await created.json()) as { id: number }).id
}

describe('handing work in', () => {
  it('answers with a reference, a time and the short checksum', async () => {
    const id = await makeAssignment()
    const sent = await post('', { action: 'submit', assignmentId: id, text: 'My answer' })
    expect(sent.status).toBe(200)
    const body = (await sent.json()) as {
      submission: { reference: string; late: boolean; checksumShort: string }
    }
    expect(body.submission.reference).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/)
    expect(body.submission.late).toBe(false)
    expect(body.submission.checksumShort).toHaveLength(8)
    const receipt = (await (
      await R.GET(new Request(`http://x/api?reference=${body.submission.reference}`))
    ).json()) as { receipt: { line: string; checksumShort: string } }
    expect(receipt.receipt.line).toContain(body.submission.reference)
    expect(receipt.receipt.checksumShort).toBe(body.submission.checksumShort)
  })

  it('marks a late arrival and refuses an empty draft', async () => {
    const id = await makeAssignment(Date.now() - 60_000)
    const late = await post('', { action: 'submit', assignmentId: id, text: 'Late work' })
    expect(((await late.json()) as { submission: { late: boolean } }).submission.late).toBe(true)
    const empty = await post('', { action: 'submit', assignmentId: id })
    expect(empty.status).toBe(400)
    expect(((await empty.json()) as { error: string }).error).toBe('empty')
    const long = await post('', { action: 'submit', assignmentId: id, text: 'x'.repeat(20_001) })
    expect(long.status).toBe(400)
    const unknown = await post('', { action: 'submit', assignmentId: 999_999, text: 'x' })
    expect(unknown.status).toBe(404)
  })

  it('shows the learner their own submission and answers 404 for an unknown receipt', async () => {
    const id = await makeAssignment()
    await post('', { action: 'submit', assignmentId: id, text: 'Mine' })
    const own = (await (await R.GET(new Request(`http://x/api?assignmentId=${id}`))).json()) as {
      submission: { text: string }
      receipt: { reference: string }
    }
    expect(own.submission.text).toBe('Mine')
    expect(own.receipt.reference).toHaveLength(9)
    expect((await R.GET(new Request('http://x/api?reference=ZZZZ-ZZZZ'))).status).toBe(404)
  })
})
