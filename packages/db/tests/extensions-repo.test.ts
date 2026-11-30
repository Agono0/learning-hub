/** assignment_extensions on a migrated database: one learner moves, the others do not (LMS-168). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Ext from '../src/repos/extensions'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ext-')), 'r.db')

const DAY = 24 * 60 * 60 * 1000
const now = Date.UTC(2026, 0, 10, 9, 0, 0)

let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let ext: typeof Ext
let assignmentId = 0

beforeAll(async () => {
  const core = await import('../src/index')
  db = core.getDb()
  schema = await import('../src/schema')
  ext = await import('../src/repos/extensions')
  db.delete(schema.extensions).run()
  db.delete(schema.enrollments).run()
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
    .values({ trackId: track.id, title: 'Drawing', endsAt: now + 30 * DAY })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
  assignmentId = db
    .insert(schema.assignments)
    .values({
      courseId,
      title: 'Sketch',
      dueAt: now + 2 * DAY,
      pointsMax: 100,
      state: 'published',
      createdAt: '',
      updatedAt: '',
    })
    .returning({ id: schema.assignments.id })
    .all()[0]!.id
  for (const userId of ['sara', 'omar']) {
    db.insert(schema.enrollments).values({ courseId, userId, state: 'active' }).run()
  }
})

describe('an extension on the database', () => {
  it('moves one learner and leaves the other due time byte-identical', () => {
    const before = ext.extensionView(assignmentId)!
    const granted = ext.grantExtensionDetailed({
      assignmentId,
      userId: 'sara',
      dueAt: now + 5 * DAY,
      reason: 'illness',
      grantedBy: 'teacher',
      now,
    })
    expect(granted.ok).toBe(true)
    if (!granted.ok) return
    const after = granted.view
    const sara = after.learners.find((row) => row.userId === 'sara')!
    const omar = after.learners.find((row) => row.userId === 'omar')!
    const omarBefore = before.learners.find((row) => row.userId === 'omar')!
    expect(sara.dueAt).toBe(now + 5 * DAY)
    expect(JSON.stringify(omar.dueAt)).toBe(JSON.stringify(omarBefore.dueAt))
    expect(after.extensions).toHaveLength(1)
  })

  it('refuses a missing reason, a past time and a time past the course end', () => {
    expect(
      ext.grantExtensionDetailed({
        assignmentId,
        userId: 'omar',
        dueAt: now + 3 * DAY,
        reason: '',
        grantedBy: 'teacher',
        now,
      }),
    ).toMatchObject({ ok: false, code: 'reason_required' })
    expect(
      ext.grantExtensionDetailed({
        assignmentId,
        userId: 'omar',
        dueAt: now - DAY,
        reason: 'family',
        grantedBy: 'teacher',
        now,
      }),
    ).toMatchObject({ ok: false, code: 'past_time' })
    expect(
      ext.grantExtensionDetailed({
        assignmentId,
        userId: 'omar',
        dueAt: now + 40 * DAY,
        reason: 'other',
        grantedBy: 'teacher',
        now,
      }),
    ).toMatchObject({ ok: false, code: 'past_course_end', courseEndsAt: now + 30 * DAY })
  })

  it('restores the course due time when withdrawn', () => {
    const view = ext.extensionView(assignmentId)!
    const live = view.extensions.find((row) => row.userId === 'sara')!
    const withdrawn = ext.withdrawExtension(Number(live.id), now + DAY)
    expect(withdrawn.ok).toBe(true)
    if (!withdrawn.ok) return
    expect(withdrawn.view.learners.find((row) => row.userId === 'sara')!.dueAt).toBe(now + 2 * DAY)
    expect(withdrawn.view.extensions[0]!.withdrawnAt).toBe(now + DAY)
  })
})
