/** Grading rows (LMS-095 to LMS-097): release, regrade history, the request and the export rows. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let G: typeof import('../src/repos/grading')
let S: typeof import('../src/repos/submissions')
let A: typeof import('../src/repos/assignments')
let db: import('../src/index').LearningHubDB
let courseId = 0
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const DUE = Date.UTC(2026, 11, 2, 10, 0)

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-grd-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  G = await import('../src/repos/grading')
  S = await import('../src/repos/submissions')
  A = await import('../src/repos/assignments')
  const schema = await import('../src/schema')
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
    .values({ title: 'Geo' })
    .returning({ id: schema.tracks.id })
    .all()[0]!
  courseId = db
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Maps' })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
  // Handing work in belongs to the course's learners: every id this suite hands work in as is
  // enrolled here, so the suite stays about the caps and the receipt, not about the guard.
  for (const userId of ['u1', 'u2']) {
    db.insert(schema.enrollments)
      .values({ courseId, userId, state: 'active', enrolledAt: NOW })
      .run()
  }
})

const setup = () => {
  const assignmentId = (
    A.createAssignment(
      {
        courseId,
        title: 'Map reading',
        dueAt: DUE,
        zone: 'Africa/Cairo',
        pointsMax: 20,
        state: 'published',
      },
      NOW,
      db,
    ) as { id: number }
  ).id
  const submissionId = (
    S.createSubmission({ assignmentId, userId: 'u1', text: 'My answer' }, NOW, db) as {
      submission: { id: number }
    }
  ).submission.id
  return { assignmentId, submissionId }
}

const picks = [
  { criterionId: 'accuracy', level: 'good', points: 12 },
  { criterionId: 'clarity', level: 'fair', points: 4 },
]

describe('feedback', () => {
  it('stays hidden until released, then the learner reads it with the total', () => {
    const { submissionId } = setup()
    expect(G.releasedFeedbackOf(submissionId, db)).toBeNull()
    expect(
      G.saveFeedback(
        {
          submissionId,
          picks,
          notes: [{ criterionId: 'accuracy', note: 'Your scale is right.' }],
          overallNote: 'Tidy work.',
        },
        db,
      ),
    ).toEqual({ ok: true, total: 16 })
    expect(G.releasedFeedbackOf(submissionId, db)).toBeNull()
    expect(G.releaseFeedback(submissionId, 'teacher', NOW + 1, db)).toEqual({ ok: true, total: 16 })
    const released = G.releasedFeedbackOf(submissionId, db)!
    expect(released.total).toBe(16)
    expect(released.arithmetic).toBe('accuracy good 12 + clarity fair 4 = 16')
    expect(G.saveFeedback({ submissionId, picks, notes: [], overallNote: 'x' }, db)).toEqual({
      ok: false,
      error: { code: 'released' },
    })
    expect(G.markFeedbackRead(submissionId, NOW + 2, db)).toBe(true)
    expect(G.markFeedbackRead(submissionId, NOW + 3, db)).toBe(false)
  })

  it('refuses a note on a criterion that was not picked', () => {
    const { submissionId } = setup()
    expect(
      G.saveFeedback(
        {
          submissionId,
          picks,
          notes: [{ criterionId: 'other', note: 'x' }],
          overallNote: '',
        },
        db,
      ),
    ).toEqual({ ok: false, error: { code: 'orphan_note', criterionId: 'other' } })
  })
})

describe('changing a grade', () => {
  it('keeps the earlier total and refuses a learner', () => {
    const { submissionId } = setup()
    G.saveFeedback({ submissionId, picks, notes: [], overallNote: '' }, db)
    G.releaseFeedback(submissionId, 'teacher', NOW, db)
    const changed = G.regrade(
      {
        submissionId,
        newTotal: 18,
        reason: 'second read of the evidence',
        actorId: 'teacher',
        role: 'assigned_teacher',
        now: NOW + 10,
      },
      db,
    )
    expect(changed.ok).toBe(true)
    const history = G.changesOf(submissionId, db)
    expect(history).toHaveLength(1)
    expect(history[0]!.previousTotal).toBe(16)
    expect(history[0]!.newTotal).toBe(18)
    expect(G.feedbackOf(submissionId, db)!.total).toBe(18)
    expect(
      G.regrade(
        { submissionId, newTotal: 20, reason: 'x', actorId: 'u1', role: 'learner', now: NOW + 11 },
        db,
      ),
    ).toEqual({ ok: false, error: { code: 'not_a_teacher' } })
  })

  it('takes one regrade request per assignment', () => {
    const { submissionId } = setup()
    expect(G.requestRegrade({ submissionId, note: 'Please look again.' }, NOW, db)).toEqual({
      ok: true,
    })
    expect(G.requestRegrade({ submissionId, note: 'Again.' }, NOW + 1, db)).toEqual({
      ok: false,
      error: { code: 'already_requested' },
    })
    expect(G.regradeRequestOf(submissionId, db)!.state).toBe('open')
  })
})

describe('the export rows', () => {
  it('gives an ungraded row an empty total and records the export', () => {
    const { assignmentId, submissionId } = setup()
    S.createSubmission({ assignmentId, userId: 'u2', text: 'Second' }, NOW + 1, db)
    G.saveFeedback({ submissionId, picks, notes: [], overallNote: '' }, db)
    G.releaseFeedback(submissionId, 'teacher', NOW + 2, db)
    const rows = G.gradebookRows(courseId, db)
    expect(rows).toHaveLength(2)
    const graded = rows.find((row) => row.learner === 'u1')!
    const ungraded = rows.find((row) => row.learner === 'u2')!
    expect(graded.total).toBe(16)
    expect(graded.releaseState).toBe('released')
    expect(ungraded.total).toBeNull()
    expect(ungraded.releaseState).toBe('not_released')
    G.recordExport({ courseId, actorId: 'teacher', rowCount: rows.length }, NOW, db)
    expect(G.exportsOf(courseId, db)).toBe(1)
  })
})
