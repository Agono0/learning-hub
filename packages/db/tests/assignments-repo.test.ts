/** Assignment rows (LMS-090): the publish guard, the draft rule and the points lock. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/assignments')
let db: import('../src/index').LearningHubDB
let courseId = 0
const LEARNER = 'u1'
const OUTSIDER = 'u-outsider'
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const DUE = Date.UTC(2026, 11, 10, 17, 0)

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-asg-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/assignments')
  const S = await import('../src/schema')
  db.delete(S.submissions).run()
  db.delete(S.assignments).run()
  db.delete(S.courses).run()
  db.delete(S.tracks).run()
  const track = db
    .insert(S.tracks)
    .values({ title: 'Arts' })
    .returning({ id: S.tracks.id })
    .all()[0]!
  courseId = db
    .insert(S.courses)
    .values({ trackId: track.id, title: 'Writing' })
    .returning({ id: S.courses.id })
    .all()[0]!.id
  // The work belongs to the course and only its learners read it, so the learner this suite reads
  // as is enrolled here. `outsider` is the same install without an enrolment.
  db.insert(S.enrollments)
    .values({ courseId, userId: LEARNER, state: 'active', enrolledAt: NOW })
    .run()
})

describe('publishing', () => {
  it('refuses a publish without a due date and a maximum, naming both', () => {
    expect(R.createAssignment({ courseId, title: 'Essay', state: 'published' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'missing_fields', missing: ['due date', 'points maximum'] },
    })
    const created = R.createAssignment({ courseId, title: 'Essay' }, NOW, db)
    expect(created.ok).toBe(true)
    const id = (created as { id: number }).id
    expect(R.publishAssignment(id, NOW, db)).toEqual({
      ok: false,
      error: { code: 'missing_fields', missing: ['due date', 'points maximum'] },
    })
    expect(
      R.updateAssignment(id, { dueAt: DUE, zone: 'Africa/Cairo', pointsMax: 20 }, NOW, db),
    ).toEqual({ ok: true })
    expect(R.publishAssignment(id, NOW, db)).toEqual({ ok: true })
  })
})

describe('what a learner reads', () => {
  it('hides a draft by direct id and shows the judging line once published', () => {
    const created = R.createAssignment(
      { courseId, title: 'Draft work', instructions: 'Read this.' },
      NOW,
      db,
    )
    const id = (created as { id: number }).id
    expect(R.getAssignmentForLearner(id, LEARNER, db)).toBeNull()
    expect(R.listAssignments(courseId, db)).toHaveLength(1)
    expect(R.listAssignmentsForLearner(courseId, LEARNER, db)).toHaveLength(0)
    R.updateAssignment(
      id,
      { dueAt: DUE, zone: 'Africa/Cairo', pointsMax: 20, rubricId: 'rub-9', state: 'published' },
      NOW,
      db,
    )
    const view = R.getAssignmentForLearner(id, LEARNER, db)!
    expect(view.judgingBasis).toBe('Marked out of 20 against the rubric.')
    expect(view.state).toBe('published')
    expect(R.listAssignmentsForLearner(courseId, LEARNER, db).map((a) => a.id)).toEqual([id])
  })

  it('gives a learner outside the course nothing, published or not', () => {
    const created = R.createAssignment(
      {
        courseId,
        title: 'Visible to the course only',
        dueAt: DUE,
        zone: 'Africa/Cairo',
        pointsMax: 10,
        state: 'published',
      },
      NOW,
      db,
    )
    const id = (created as { id: number }).id
    expect(R.learnerEnrolledIn(courseId, OUTSIDER, db)).toBe(false)
    expect(R.getAssignmentForLearner(id, OUTSIDER, db)).toBeNull()
    expect(R.listAssignmentsForLearner(courseId, OUTSIDER, db)).toEqual([])
    expect(R.listAssignments(courseId, db)).toHaveLength(1)
  })
})

describe('editing', () => {
  it('locks the maximum after a submission and still takes instructions', async () => {
    const created = R.createAssignment(
      {
        courseId,
        title: 'Lab',
        dueAt: DUE,
        zone: 'Africa/Cairo',
        pointsMax: 10,
        state: 'published',
      },
      NOW,
      db,
    )
    const id = (created as { id: number }).id
    const { createSubmission } = await import('../src/repos/submissions')
    createSubmission({ assignmentId: id, userId: LEARNER, text: 'my work' }, NOW, db)
    expect(R.updateAssignment(id, { pointsMax: 15 }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'points_locked', pointsMax: 10 },
    })
    expect(R.updateAssignment(id, { instructions: 'New wording.' }, NOW, db)).toEqual({
      ok: true,
    })
    expect(R.getAssignmentForLearner(id, LEARNER, db)!.instructions).toBe('New wording.')
    expect(R.updateAssignment(id, { pointsMax: 15 }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'points_locked', pointsMax: 10 },
    })
  })
})
