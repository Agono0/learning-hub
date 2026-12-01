/** /api/curriculum/result: the learner's own mark, and nothing for anyone else. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-result-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const OWNER = await (await import('./helpers/owner-auth')).testOwnerId()

let R: typeof import('../src/server/handlers/curriculum/result/route')
let assignmentId = 0
let submissionId = 0

beforeAll(async () => {
  const dbmod = await import('@learning-hub/db')
  const schema = await import('@learning-hub/db')
  const db = dbmod.getDb()
  db.delete(schema.markAdjudications).run()
  db.delete(schema.markReviews).run()
  db.delete(schema.assessmentReleases).run()
  db.delete(schema.gradeChanges).run()
  db.delete(schema.feedback).run()
  db.delete(schema.attemptMarks).run()
  db.delete(schema.rubrics).run()
  db.delete(schema.courseScales).run()
  db.delete(schema.submissions).run()
  db.delete(schema.assignments).run()
  db.delete(schema.courses).run()
  db.delete(schema.tracks).run()
  const track = db
    .insert(schema.tracks)
    .values({ title: 'Art' })
    .returning({ id: schema.tracks.id })
    .all()[0]!
  const courseId = db
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
  assignmentId = db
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
      text: 'notes',
      files: [],
      checksum: 'f'.repeat(64),
      reference: 'KL12-MN34',
      submittedAt: Date.now(),
      versionNo: 1,
    })
    .returning({ id: schema.submissions.id })
    .all()[0]!.id
  dbmod.setScale(
    courseId,
    {
      kind: 'percentage',
      bands: [
        { from: 0, to: 50, label: 'Not yet' },
        { from: 50, to: 101, label: 'Ready' },
      ],
      rounding: 'half_up',
    },
    'teacher',
  )
  dbmod.saveFeedback({
    submissionId,
    picks: [
      { criterionId: 'accuracy', level: 'good', points: 12 },
      { criterionId: 'clarity', level: 'fair', points: 4 },
    ],
    notes: [{ criterionId: 'accuracy', note: 'The scale is right.' }],
    overallNote: 'Tidy.',
  })
  dbmod.releaseFeedback(submissionId, 'teacher', Date.now())
  dbmod.releaseMark(submissionId, { raw: 16 }, 'teacher')
  R = await import('../src/server/handlers/curriculum/result/route')
})

const get = (query: string) => R.GET(new Request(`http://x/api?${query}`))

describe('the learner result', () => {
  it('shows the mark, band, criteria and release date, with no aggregate', async () => {
    const res = await get(`submissionId=${submissionId}`)
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>
    expect(body).toMatchObject({ released: true, mark: 16, maximum: 20, band: 'Ready' })
    expect((body.criteria as unknown[]).length).toBe(2)
    expect(typeof body.releaseDate).toBe('string')
    expect(body.passState).toBeNull()
    expect(body.completion).toMatchObject({ feeds: null, certificate: 'none' })
    expect(JSON.stringify(body).toLowerCase()).not.toContain('average')
    expect(JSON.stringify(body).toLowerCase()).not.toContain('percentile')
    expect(JSON.stringify(body).toLowerCase()).not.toContain('rank')
  })

  it('is refused for another learner and hides the value while held', async () => {
    expect((await get(`submissionId=${submissionId}&learnerId=someone`)).status).toBe(403)
    const mod = await import('@learning-hub/db')
    mod.holdLearner(assignmentId, { learnerId: OWNER, reason: 'checking a file' })
    const held = (await (await get(`submissionId=${submissionId}`)).json()) as Record<
      string,
      unknown
    >
    expect(held).toMatchObject({
      released: false,
      mark: null,
      band: null,
      heldReason: 'checking a file',
    })
    expect(held.criteria).toEqual([])
    mod.clearHold(assignmentId, 'default')
  })
})
