/**
 * A course copy is one unit (LMS-176).
 *
 * `copyCourse` inserts a deck, then the course, then one row per card, then the
 * units and lessons. A throw part-way used to leave the deck and a half-filled
 * draft course behind, and the client retry then made a second copy under a new
 * slug. The test forces a failure on the last kind of write (a lesson) and
 * asserts nothing from the copy survives.
 *
 * On the pre-transaction code the deck and the course are both still there when
 * the throw lands, so both assertions fail.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import type * as Life from '../src/repos/lifecycle'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-copy-atomic-')), 'c.db')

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
})

beforeEach(() => {
  db.delete(schema.trackCourseSkips).run()
  db.delete(schema.lessons).run()
  db.delete(schema.units).run()
  db.delete(schema.courses).run()
  db.delete(schema.cards).run()
  db.delete(schema.decks).run()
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

function copies() {
  return {
    decks: db.select().from(schema.decks).where(eq(schema.decks.name, 'Drawing (copy)')).all(),
    courses: db
      .select()
      .from(schema.courses)
      .where(eq(schema.courses.copiedFromId, courseId))
      .all(),
  }
}

describe('copyCourse is atomic (LMS-176)', () => {
  it('copies the structure when nothing fails', () => {
    const copied = life.copyCourse({ workspaceId: null }, courseId, { by: 'owner' })
    expect('ok' in copied && copied.ok).toBe(true)
    if (!('ok' in copied) || !copied.ok) return
    expect(copied.lessons).toBe(3)
    expect(copied.cards).toBe(2)
    expect(copies().decks).toHaveLength(1)
    expect(copies().courses).toHaveLength(1)
  })

  it('a throw on a lesson insert leaves no deck and no draft course behind', () => {
    // The lesson insert is the last write in the copy, so a trigger there makes the transaction
    // fail with the deck, the course and every card already written.
    db.$client.exec(
      "CREATE TRIGGER fail_lesson_insert BEFORE INSERT ON lessons BEGIN SELECT RAISE(ABORT, 'forced'); END;",
    )
    try {
      expect(() => life.copyCourse({ workspaceId: null }, courseId, { by: 'owner' })).toThrow()
    } finally {
      db.$client.exec('DROP TRIGGER fail_lesson_insert;')
    }
    // On the pre-transaction code both of these are 1: the orphan deck and the half-filled course.
    expect(copies().decks).toHaveLength(0)
    expect(copies().courses).toHaveLength(0)
    // The source course is untouched and still copies cleanly once the failure is gone.
    expect(life.copyCourse({ workspaceId: null }, courseId, { by: 'owner' })).toMatchObject({
      ok: true,
      lessons: 3,
    })
    expect(copies().courses).toHaveLength(1)
  })
})
