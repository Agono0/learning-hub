/** mark_reviews, mark_adjudications and assessment_releases against a real migrated database. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Mod from '../src/repos/moderation'
import type * as Marks from '../src/repos/marks'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-mod-')), 'r.db')

let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let mod: typeof Mod
let marks: typeof Marks
let marksRepo: typeof Marks
let assignmentId = 0
let submissionId = 0

beforeAll(async () => {
  const core = await import('../src/index')
  db = core.getDb()
  schema = await import('../src/schema')
  mod = await import('../src/repos/moderation')
  marks = await import('../src/repos/marks')
  marksRepo = marks
  db.delete(schema.markAdjudications).run()
  db.delete(schema.markReviews).run()
  db.delete(schema.assessmentReleases).run()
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
      userId: 'default',
      kind: 'text',
      text: 'notes',
      files: [],
      checksum: 'd'.repeat(64),
      reference: 'GH78-IJ90',
      submittedAt: Date.now(),
      versionNo: 1,
    })
    .returning({ id: schema.submissions.id })
    .all()[0]!.id
  marks.setScale(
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
})

describe('second marking', () => {
  it('keeps the second marker blind, refuses self marking and needs an adjudicator past a band', () => {
    expect(
      mod.recordMark(submissionId, { markerId: 'default', kind: 'first', value: 18 }),
    ).toMatchObject({
      ok: false,
      code: 'self_marking',
    })
    expect(
      mod.recordMark(submissionId, { markerId: 't1', kind: 'first', value: 8, comments: 'short' }),
    ).toMatchObject({
      ok: true,
      view: { final: { value: null, blocked: 'second_missing' } },
    })
    expect(mod.secondMarkerView(submissionId)).toEqual({ first: null, comments: null, blind: true })
    const second = mod.recordMark(submissionId, { markerId: 't2', kind: 'second', value: 17 })
    expect(second).toMatchObject({
      ok: true,
      view: { final: { value: null, blocked: 'disagreement' } },
    })
    expect(mod.secondMarkerView(submissionId)).toEqual({
      first: 8,
      comments: 'short',
      blind: false,
    })
    expect(mod.releaseNow(assignmentId)).toMatchObject({ ok: false, code: 'blocked' })
    const settled = mod.adjudicate(submissionId, {
      adjudicatorId: 'lead',
      value: 14,
      reason: 'third read of the file',
    })
    expect(settled).toMatchObject({
      ok: true,
      view: { final: { value: 14, source: 'adjudicated' } },
    })
  })
})

describe('releasing and holding', () => {
  it('releases once the work is in, and a hold keeps one learner hidden', () => {
    const released = mod.releaseNow(assignmentId)
    expect(released).toMatchObject({ ok: true, view: { status: 'released' } })
    const held = mod.holdLearner(assignmentId, { learnerId: 'other', reason: 'checking a file' })
    expect(held).toMatchObject({ ok: true, view: { holds: [{ learnerId: 'other' }] } })
    expect(mod.learnerReleaseView(assignmentId, 'other')).toMatchObject({
      released: false,
      value: null,
      reason: 'checking a file',
    })
    expect(mod.learnerReleaseView(assignmentId, 'default').released).toBe(true)
    const cleared = mod.clearHold(assignmentId, 'other')
    expect(cleared.view.holds).toEqual([])
  })

  it('schedules a release in the course zone and reports it due', () => {
    const scheduled = mod.setRelease(assignmentId, { mode: 'scheduled', scheduledAt: 1_000 })
    expect(scheduled).toMatchObject({ ok: true, view: { zone: 'Africa/Cairo', due: true } })
    expect(scheduled.ok && scheduled.view.learnerDate).toBe('1 Jan 1970')
  })
})

describe('a correction', () => {
  it('keeps the earlier value with its release time and routes a threshold crossing', () => {
    const released = mod.releaseNow(assignmentId)
    expect(released.ok).toBe(true)
    expect(marksRepo.releaseMark(submissionId, { raw: 14 }, 'teacher')).toMatchObject({ ok: true })
    const corrected = mod.correctMark(submissionId, {
      newValue: 6,
      reason: 'arithmetic_error',
      note: 'the sum was wrong',
      actorId: 'teacher',
    })
    expect(corrected).toMatchObject({
      ok: true,
      result: { oldValue: 14, newValue: 6, certificate: 'none' },
    })
    expect(corrected.ok && corrected.result.notice).toContain('14')
    const history = mod.correctionsOf(submissionId)
    expect(history[0]).toMatchObject({ oldValue: 14, newValue: 6, reason: 'arithmetic_error' })
    expect(history[0]!.oldReleasedAt).toBeGreaterThan(0)
    expect(
      mod.correctMark(submissionId, {
        newValue: 6,
        reason: 'other',
        note: 'same',
        actorId: 'teacher',
      }),
    ).toMatchObject({ ok: false, code: 'same_value' })
    expect(
      mod.correctMark(submissionId, {
        newValue: 5,
        reason: 'nonsense',
        note: 'x',
        actorId: 'teacher',
      }),
    ).toMatchObject({ ok: false, code: 'reason_required' })
  })
})
