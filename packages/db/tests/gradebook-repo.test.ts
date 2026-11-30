/** grade_categories, grade_items, grade_periods, settings and history on a migrated database. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Gb from '../src/repos/gradebook'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-gb-')), 'r.db')

let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let gb: typeof Gb
let courseId = 0
let assignmentId = 0

beforeAll(async () => {
  const core = await import('../src/index')
  db = core.getDb()
  schema = await import('../src/schema')
  gb = await import('../src/repos/gradebook')
  db.delete(schema.gradeHistory).run()
  db.delete(schema.gradeItems).run()
  db.delete(schema.gradePeriods).run()
  db.delete(schema.gradeCategories).run()
  db.delete(schema.gradebookSettings).run()
  db.delete(schema.attemptMarks).run()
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
  const submissionId = db
    .insert(schema.submissions)
    .values({
      assignmentId,
      userId: 'default',
      kind: 'text',
      text: 'notes',
      files: [],
      checksum: 'a1'.repeat(32),
      reference: 'MN34-OP56',
      submittedAt: Date.now(),
      versionNo: 1,
    })
    .returning({ id: schema.submissions.id })
    .all()[0]!.id
  db.insert(schema.attemptMarks)
    .values({
      submissionId,
      rawValue: 16,
      releasedValue: 16,
      releasedAt: Date.now(),
      releasedBy: 'teacher',
    })
    .run()
})

describe('categories and weights', () => {
  it('records a weight change with who made it and warns when the weights miss 100', () => {
    const first = gb.setCategories(courseId, [{ label: 'Exercises', weight: 30 }], 'teacher')
    expect(first).toMatchObject({ ok: true, view: { weights: 30 } })
    expect(first.ok && first.view.warning).toContain('add up to 30')
    const changed = gb.setCategories(
      courseId,
      [
        { label: 'Exercises', weight: 40 },
        { label: 'Exam', weight: 60 },
      ],
      'teacher',
    )
    expect(changed).toMatchObject({ ok: true, view: { weights: 100, warning: null } })
    const history = changed.ok ? changed.view.history : []
    expect(
      history.some((row) => row.action === 'weight_changed' && row.detail.includes('30 to 40')),
    ).toBe(true)
    expect(history.every((row) => row.actorId === 'teacher')).toBe(true)
  })
})

describe('items, periods and the total', () => {
  it('counts a released mark in its category and leaves an excluded item out', () => {
    const categoryId = gb.categoriesOf(courseId)[0]!.id
    gb.setItem(courseId, { assignmentId, categoryId }, 'teacher')
    const view = gb.gradebookOf(courseId)
    expect(view.items[0]).toMatchObject({ points: 16, maximum: 20, categoryId })
    expect(view.total.categories[0]).toMatchObject({ earned: 16, maximum: 20, percent: 80 })
    gb.setItem(courseId, { assignmentId, excluded: true }, 'teacher')
    expect(gb.gradebookOf(courseId).total.categories[0]).toMatchObject({ earned: 0, maximum: 0 })
  })

  it('refuses overlapping periods and switches the missing rule', () => {
    const overlapping = gb.setPeriods(
      courseId,
      [
        { label: 'Term 1', from: 0, to: 100 },
        { label: 'Term 2', from: 50, to: 200 },
      ],
      'teacher',
    )
    expect(overlapping).toMatchObject({ ok: false, code: 'periods_overlap' })
    const set = gb.setPeriods(
      courseId,
      [
        { label: 'Term 1', from: 0, to: 100 },
        { label: 'Term 2', from: 100, to: 200 },
      ],
      'teacher',
    )
    expect(set).toMatchObject({ ok: true })
    expect(gb.setMissingRule(courseId, 'zero', 'teacher')).toMatchObject({
      ok: true,
      view: { missing: 'zero' },
    })
    expect(gb.setMissingRule(courseId, 'half', 'teacher')).toMatchObject({
      ok: false,
      code: 'bad_rule',
    })
  })
})
