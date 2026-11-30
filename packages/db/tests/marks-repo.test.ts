/** course_scales, rubrics and attempt_marks against a real migrated database. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Marks from '../src/repos/marks'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-marks-')), 'r.db')

let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let marks: typeof Marks
let courseId = 0
let assignmentId = 0
let submissionId = 0

beforeAll(async () => {
  const mod = await import('../src/index')
  db = mod.getDb()
  schema = await import('../src/schema')
  marks = await import('../src/repos/marks')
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
  courseId = db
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
      userId: 'default',
      kind: 'text',
      text: 'notes',
      files: [],
      checksum: 'b'.repeat(64),
      reference: 'CD34-EF56',
      submittedAt: Date.now(),
      versionNo: 1,
    })
    .returning({ id: schema.submissions.id })
    .all()[0]!.id
})

describe('the course scale', () => {
  it('is one per course, refuses ranking words and holds still once a mark is released', () => {
    expect(marks.scaleView(courseId).scale).toBeNull()
    expect(marks.setScale(courseId, { kind: 'points' }, 'teacher')).toMatchObject({ ok: true })
    expect(
      marks.setScale(
        courseId,
        { kind: 'percentage', bands: [{ from: 0, to: 100, label: 'Top of the class' }] },
        'teacher',
      ),
    ).toMatchObject({ ok: false, code: 'ranking_language' })
    const set = marks.setScale(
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
    expect(set).toMatchObject({ ok: true, view: { canChange: true, releasedMarks: 0 } })
    expect(marks.releaseMark(submissionId, { raw: 18 }, 'teacher')).toMatchObject({ ok: true })
    expect(marks.releasedMarkCount(courseId)).toBe(1)
    expect(marks.scaleView(courseId)).toMatchObject({ canChange: false, releasedMarks: 1 })
    expect(
      marks.setScale(
        courseId,
        { kind: 'percentage', bands: [{ from: 0, to: 101, label: 'Ready' }] },
        'teacher',
      ),
    ).toMatchObject({ ok: false, code: 'marks_released', affected: 1 })
    expect(
      marks.setScale(
        courseId,
        {
          kind: 'percentage',
          bands: [
            { from: 0, to: 50, label: 'Not yet' },
            { from: 50, to: 101, label: 'Ready' },
          ],
          rounding: 'half_up',
          halfMarks: true,
        },
        'teacher',
      ),
    ).toMatchObject({ ok: true })
  })
})

describe('the pass threshold', () => {
  it('takes a band edge only, and reports no completion without one', () => {
    expect(
      marks.setScale(
        courseId,
        {
          kind: 'percentage',
          bands: [
            { from: 0, to: 50, label: 'Not yet' },
            { from: 50, to: 101, label: 'Ready' },
          ],
          passThreshold: 65,
        },
        'teacher',
      ),
    ).toMatchObject({ ok: false, code: 'not_a_boundary' })
    const set = marks.setScale(
      courseId,
      {
        kind: 'percentage',
        bands: [
          { from: 0, to: 50, label: 'Not yet' },
          { from: 50, to: 101, label: 'Ready' },
        ],
        passThreshold: 50,
      },
      'teacher',
    )
    expect(set).toMatchObject({ ok: true, view: { threshold: 50, thresholdOptions: [0, 50] } })
  })
})

describe('a released mark', () => {
  it('keeps the raw value, rounds once and states the band', () => {
    const view = marks.markView(submissionId)!
    expect(view.mark).toMatchObject({ raw: 18, released: 18, rounded: false })
    expect(view.conversion!.band!.label).toBe('Ready')
    expect(view.conversion!.sentence).toContain('18 of 20 is 90 percent')
  })
})

describe('a rubric', () => {
  const criteria = [
    {
      id: 'accuracy',
      label: 'Accuracy',
      levels: [
        { id: 'weak', label: 'Weak', points: 4 },
        { id: 'good', label: 'Good', points: 12 },
      ],
    },
  ]

  it('refuses a rubric over the assessment total and blocks release while a criterion is unmarked', () => {
    expect(
      marks.setRubric(assignmentId, [
        { ...criteria[0]!, levels: [{ id: 'x', label: 'X', points: 30 }] },
      ]),
    ).toMatchObject({
      ok: false,
      code: 'over_total',
    })
    expect(marks.setRubric(assignmentId, criteria)).toMatchObject({
      ok: true,
      rubric: { totalPoints: 12 },
    })
    expect(
      marks.releaseMark(
        submissionId,
        { picks: [{ criterionId: 'other', levelId: 'good' }] },
        'teacher',
      ),
    ).toMatchObject({ ok: false, code: 'unmarked' })
    expect(
      marks.releaseMark(
        submissionId,
        { picks: [{ criterionId: 'accuracy', levelId: 'good' }] },
        'teacher',
      ),
    ).toMatchObject({ ok: true, view: { mark: { raw: 12, released: 12 } } })
  })

  it('refuses a half mark when the course disallows them', () => {
    expect(
      marks.setScale(
        courseId,
        {
          kind: 'percentage',
          bands: [
            { from: 0, to: 50, label: 'Not yet' },
            { from: 50, to: 101, label: 'Ready' },
          ],
          rounding: 'half_up',
          halfMarks: false,
        },
        'teacher',
      ),
    ).toMatchObject({ ok: true })
    expect(marks.releaseMark(submissionId, { raw: 12.5 }, 'teacher')).toMatchObject({
      ok: false,
      code: 'half_not_allowed',
    })
  })
})
