/** /api/curriculum/grading: draft, release, regrade, request and the export. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-grdapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const OWNER = await (await import('./helpers/owner-auth')).testOwnerId()

let R: typeof import('../src/server/handlers/curriculum/grading/route')
let courseId = 0
let submissionId = 0
const picks = [
  { criterionId: 'accuracy', level: 'good', points: 12 },
  { criterionId: 'clarity', level: 'fair', points: 4 },
]
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  const { getDb } = await import('@learning-hub/db')
  const schema = await import('@learning-hub/db')
  const db = getDb()
  db.delete(schema.gradeChanges).run()
  db.delete(schema.regradeRequests).run()
  db.delete(schema.feedback).run()
  db.delete(schema.gradebookExports).run()
  db.delete(schema.submissions).run()
  db.delete(schema.assignments).run()
  db.delete(schema.courses).run()
  db.delete(schema.tracks).run()
  const track = db
    .insert(schema.tracks)
    .values({ title: 'Art' })
    .returning({ id: schema.tracks.id })
    .all()[0]!
  courseId = db
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
  const assignmentId = db
    .insert(schema.assignments)
    .values({
      courseId,
      title: 'Sketch',
      dueAt: Date.now() + 3_600_000,
      zone: 'Africa/Cairo',
      pointsMax: 20,
      state: 'published',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    })
    .returning({ id: schema.assignments.id })
    .all()[0]!.id
  submissionId = db
    .insert(schema.submissions)
    .values({
      assignmentId,
      userId: OWNER,
      kind: 'text',
      text: 'my sketch notes',
      files: [],
      checksum: 'a'.repeat(64),
      reference: 'AB12-CD34',
      submittedAt: Date.now(),
      versionNo: 1,
    })
    .returning({ id: schema.submissions.id })
    .all()[0]!.id
  R = await import('../src/server/handlers/curriculum/grading/route')
})

describe('feedback', () => {
  it('stays invisible until released, then shows the total and how it was reached', async () => {
    const drafted = await R.POST(
      req({
        action: 'draft',
        submissionId,
        picks,
        notes: [{ criterionId: 'accuracy', note: 'The scale is right.' }],
        overallNote: 'Tidy.',
      }),
    )
    expect(drafted.status).toBe(200)
    expect(((await drafted.json()) as { total: number }).total).toBe(16)
    const before = (await (
      await R.GET(new Request(`http://x/api?submissionId=${submissionId}`))
    ).json()) as { feedback: unknown; draft: { total: number } }
    expect(before.feedback).toBeNull()
    expect(before.draft.total).toBe(16)
    expect((await R.POST(req({ action: 'release', submissionId, releasedBy: OWNER }))).status).toBe(
      200,
    )
    const after = (await (
      await R.GET(new Request(`http://x/api?submissionId=${submissionId}`))
    ).json()) as { feedback: { total: number; arithmetic: string; notes: { note: string }[] } }
    expect(after.feedback.total).toBe(16)
    expect(after.feedback.arithmetic).toContain('= 16')
    expect(after.feedback.notes[0]!.note).toContain('scale')
    const again = await R.POST(
      req({ action: 'draft', submissionId, picks, notes: [], overallNote: '' }),
    )
    expect(again.status).toBe(409)
  })
})

describe('a corrected grade', () => {
  it('keeps the earlier total, refuses a learner and records the request once', async () => {
    const changed = await R.POST(
      req({
        action: 'regrade',
        submissionId,
        newTotal: 18,
        reason: 'second read',
        actorId: OWNER,
        role: 'assigned_teacher',
      }),
    )
    expect(changed.status).toBe(200)
    const body = (await changed.json()) as { notice: string }
    expect(body.notice).toContain('replaced')
    // The role is derived from the caller's capabilities, never read from the request, so the
    // learner refusal is a rule of the grading core, checked on it directly.
    const { regrade } = await import('@learning-hub/db')
    const learner = regrade({
      submissionId,
      newTotal: 20,
      reason: 'please',
      actorId: OWNER,
      role: 'learner',
      now: Date.now(),
    })
    expect(learner.ok).toBe(false)
    expect(
      (await R.POST(req({ action: 'request', submissionId, note: 'look again' }))).status,
    ).toBe(200)
    expect((await R.POST(req({ action: 'request', submissionId, note: 'again' }))).status).toBe(409)
    const view = (await (
      await R.GET(new Request(`http://x/api?submissionId=${submissionId}`))
    ).json()) as {
      changes: { previousTotal: number; newTotal: number }[]
      request: { state: string }
    }
    expect(view.changes[0]).toMatchObject({ previousTotal: 16, newTotal: 18 })
    expect(view.request.state).toBe('open')
  })

  it('records the signed-in caller when the body names no actor, and refuses a body that names another', async () => {
    // The role is derived and the actor is filled from the session, so a body carrying neither is the
    // ordinary shape and must still record who did it.
    const bare = await R.POST(
      req({ action: 'regrade', submissionId, newTotal: 19, reason: 'body names no actor' }),
    )
    expect(bare.status).toBe(200)
    const named = await R.POST(
      req({
        action: 'regrade',
        submissionId,
        newTotal: 20,
        reason: 'someone else',
        actorId: 'usr_not_me',
      }),
    )
    expect(named.status).toBe(403)
    const view = (await (
      await R.GET(new Request(`http://x/api?submissionId=${submissionId}`))
    ).json()) as { changes: { reason: string; actorId: string }[] }
    expect(
      view.changes.some(
        (change) => change.reason === 'body names no actor' && change.actorId === OWNER,
      ),
    ).toBe(true)
    expect(view.changes.some((change) => change.actorId === 'usr_not_me')).toBe(false)
  })
})

describe('the export', () => {
  it('lists the fixed columns, writes no submission text and records the export', async () => {
    const out = await R.POST(req({ action: 'export', courseId, actorId: OWNER }))
    expect(out.status).toBe(200)
    const body = (await out.json()) as { columns: string[]; rowCount: number; csv: string }
    expect(body.columns).toEqual([
      'learner',
      'assignment',
      'submitted_at',
      'late',
      'total',
      'maximum',
      'release_state',
    ])
    expect(body.rowCount).toBe(1)
    expect(body.csv).toContain(`${OWNER},Sketch`)
    expect(body.csv).not.toContain('my sketch notes')
    expect(body.csv.split('\n')[0]).toBe(body.columns.join(','))
  })
})
