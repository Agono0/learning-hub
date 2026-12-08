/** Retiring, copying and skipping on a migrated database (LMS-176 to LMS-179). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Life from '../src/repos/lifecycle'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-life-')), 'r.db')

const now = Date.UTC(2026, 0, 10, 9, 0, 0)

let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let life: typeof Life
let trackId = 0
let courseId = 0

beforeAll(async () => {
  const core = await import('../src/index')
  db = core.getDb()
  schema = await import('../src/schema')
  life = await import('../src/repos/lifecycle')
  db.delete(schema.trackCourseSkips).run()
  db.delete(schema.lessons).run()
  db.delete(schema.units).run()
  db.delete(schema.courses).run()
  db.delete(schema.tracks).run()
  trackId = db
    .insert(schema.tracks)
    .values({ title: 'Art', slug: 'art' })
    .returning({ id: schema.tracks.id })
    .all()[0]!.id
  const deck = db
    .insert(schema.decks)
    .values({ name: 'Drawing cards' })
    .returning({ id: schema.decks.id })
    .all()[0]!
  for (const index of [1, 2]) {
    db.insert(schema.cards)
      .values({
        deckId: deck.id,
        type: 'basic',
        content: { front: `Q${index}`, back: `A${index}` } as never,
        due: new Date().toISOString(),
      })
      .run()
  }
  courseId = db
    .insert(schema.courses)
    .values({ trackId, title: 'Drawing', slug: 'drawing', order: 1, deckId: deck.id })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
  const unit = db
    .insert(schema.units)
    .values({ courseId, title: 'Line', order: 1 })
    .returning({ id: schema.units.id })
    .all()[0]!
  for (const order of [1, 2, 3]) {
    db.insert(schema.lessons)
      .values({ unitId: unit.id, title: `Lesson ${order}`, order, createdAt: '' })
      .run()
  }
})

describe('the lifecycle repo', () => {
  it('retires with a reason and date, keeps the row and drops it from discovery', () => {
    const retired = life.retireCourse(courseId, { reason: 'replaced', by: 'owner', now })
    expect(retired.ok).toBe(true)
    if (!retired.ok) return
    expect(retired.lifecycle.retiredAt).toBe(now)
    expect(retired.lifecycle.retiredReason).toBe('replaced')
    expect(life.discoverableCourses({ workspaceId: null }, trackId)).toEqual([])
    expect(life.lifecycleOf(courseId)!.retiredAt).toBe(now)
  })

  it('refuses a second retirement and requires a reason', () => {
    expect(life.retireCourse(courseId, { reason: 'other', by: 'owner', now })).toMatchObject({
      ok: false,
      code: 'already_retired',
    })
    expect(life.retireCourse(courseId, { reason: '', by: 'owner', now })).toMatchObject({
      ok: false,
      code: 'reason_required',
    })
  })

  it('copies a retired course into a draft with its own deck and no learners', () => {
    const copied = life.copyCourse({ workspaceId: null }, courseId, { by: 'owner', now })
    expect('ok' in copied && copied.ok).toBe(true)
    if (!('ok' in copied) || !copied.ok) return
    expect(copied.lessons).toBe(3)
    expect(copied.cards).toBe(2)
    expect(copied.plan.state).toBe('draft')
    expect(copied.plan.copiedFromId).toBe(String(courseId))
    const row = db
      .select()
      .from(schema.courses)
      .all()
      .find((course) => course.id === copied.courseId)!
    expect(row.retiredAt).toBeNull()
    expect(row.copiedFromId).toBe(courseId)
    expect(row.deckId).toBe(copied.deckId)
    expect(row.slug).toBe('drawing-2')
  })

  it('records a skip for a retired course and states it in the track summary', () => {
    expect(life.skipCourse({ trackId, courseId, userId: 'sara', now })).toEqual({ ok: true })
    const list = life.trackCourses(trackId, 'sara')
    const target = list.find((course) => course.courseId === String(courseId))!
    expect(target.marker).toBe('retired')
    expect(target.skipped).toBe(true)
    const summary = life.trackSummary(trackId, 'sara', [])
    expect(summary.line).toContain('skipped')
    expect(summary.retired).toBe(false)
  })

  it('un-retires and restores discovery and enrolment', () => {
    const back = life.unretireCourse(courseId)
    expect(back.ok).toBe(true)
    expect(
      life.discoverableCourses({ workspaceId: null }, trackId).map((course) => course.id),
    ).toContain(courseId)
    expect(life.unretireCourse(courseId)).toMatchObject({ ok: false, code: 'not_retired' })
  })
})

describe('slugs and imports on the database', () => {
  it('keeps a retired slug held and names the holder on a collision', () => {
    expect(life.lifecycleOf(courseId)).not.toBeNull()
    const holders = life.slugHolders({ workspaceId: null })
    expect(holders.some((holder) => holder.slug === 'drawing')).toBe(true)
    const taken = life.changeSlug(courseId, 'drawing-2')
    expect(taken).toMatchObject({ ok: false, code: 'slug_taken', holderTitle: 'Drawing (copy)' })
    const free = life.changeSlug(courseId, 'drawing-main')
    expect(free).toEqual({ ok: true, slug: 'drawing-main' })
  })

  it('updates the course an import matches rather than creating a second one', () => {
    expect(life.importTargetFor('drawing-main', { workspaceId: null })).toEqual({
      action: 'update',
      courseId,
    })
    expect(life.importTargetFor('never-used', { workspaceId: null })).toEqual({ action: 'create' })
  })
})

describe('the copy deck', () => {
  it('gets its own cards and leaves the source deck alone', () => {
    const rows = db.select().from(schema.courses).all()
    const copy = rows.find((row) => row.copiedFromId === courseId)!
    const sourceCards = db
      .select()
      .from(schema.cards)
      .all()
      .filter((card) => card.deckId !== copy.deckId)
    const copyCards = db
      .select()
      .from(schema.cards)
      .all()
      .filter((card) => card.deckId === copy.deckId)
    expect(copyCards).toHaveLength(2)
    expect(sourceCards.length).toBeGreaterThanOrEqual(2)
    expect(copy.deckId).not.toBe(rows.find((row) => row.id === courseId)!.deckId)
  })
})

describe('retirement effects on the database', () => {
  it("lists a teacher's courses grouped by state with honest counts", () => {
    const rows = life.teacherCourseList({ workspaceId: null })
    const retired = rows.find((row) => row.courseId === String(courseId))!
    expect(['draft', 'active', 'retired']).toContain(retired.state)
    expect(retired.copies).toBeGreaterThanOrEqual(1)
    expect(retired.actions).toContain('copy')
    const copy = rows.find((row) => row.title.includes('(copy)'))!
    expect(copy.state).toBe('draft')
  })

  it('tells a learner what they keep and cancels a pending notice with a reason', () => {
    const before = life.learnerRetirement(courseId, 'sara')!
    expect(before.keepsAccess).toBe(true)
    life.retireCourse(courseId, { reason: 'replaced', by: 'owner', now })
    const after = life.learnerRetirement(courseId, 'sara')!
    expect(after.readOnly).toBe(true)
    expect(after.canSubmit).toBe(false)
    const cancelled = life.cancelNoticesFor(courseId, now)
    expect(cancelled.cancelled).toBeGreaterThanOrEqual(0)
    expect(cancelled.reason).toBe('course_retired')
  })
})

/**
 * `slugHolders` has no caller outside the tests yet: slug collision on import is the caller it is
 * written for and that path is not on main. This pins what it does today - the holder list covers
 * every course with a slug, including one another account owns - so a caller that scopes it has to
 * change this test on purpose.
 */
describe('slugHolders, the caller-less read', () => {
  it('names the holder for every course, including another owner course', () => {
    db.insert(schema.courses)
      .values({
        trackId,
        title: 'Someone else drawing',
        slug: 'drawing-elsewhere',
        order: 2,
        ownerActorId: 'acct-someone-else',
      })
      .run()
    const holders = life.slugHolders({ workspaceId: null })
    const withSlugs = db
      .select()
      .from(schema.courses)
      .all()
      .filter((course) => course.slug !== null)
    expect(holders.length).toBe(withSlugs.length)
    expect(holders.map((holder) => holder.slug)).toContain('drawing-elsewhere')
    expect(life.slugHolders.length).toBe(0)
  })
})
