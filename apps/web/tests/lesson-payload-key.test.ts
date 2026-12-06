/**
 * GET /api/curriculum/lessons/:id — the lesson player's payload carries the question, not the key.
 *
 * `getLessonView` returns the stored exercise whole and the route sent it as it was, so every
 * answer-bearing field of all twelve exercise types reached the browser before the learner had
 * answered. The route now sends the same allowlisted projection the final exam uses
 * (src/server/exam-public.ts), keeps the shuffle the same on every request, and the practice route
 * maps shuffled answers back before grading, still against the stored card.
 *
 * Lessons differ from exams in one place: a free-text model answer and a code solution stay,
 * because the learner's self-check compares against them and their score is their own.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exerciseSchema } from '@learning-hub/core/practice'
import { LESSON_REVEALS, WITHHELD_FIELDS } from '@/server/exam-public'
import { KEY, rows } from './helpers/exercise-rows'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-lesson-key-')), 'c.db')

let lessonRoute: typeof import('@/server/handlers/curriculum/lessons/[id]/route')
let practiceRoute: typeof import('@/server/handlers/curriculum/practice/route')
let owner: TestOwner
let lessonId = 0
const cardIdOf: Record<string, number> = {}

type Served = { cardId: number; exercise: Record<string, unknown> }

beforeAll(async () => {
  owner = await makeTestOwner()
  lessonRoute = await import('@/server/handlers/curriculum/lessons/[id]/route')
  practiceRoute = await import('@/server/handlers/curriculum/practice/route')
  const { db, tracks, courses, units, lessons, cards, decks, enrollments } =
    await import('@learning-hub/db')
  const track = db.insert(tracks).values({ title: 'T' }).returning().all()[0]!
  const courseId = db
    .insert(courses)
    .values({ trackId: track.id, title: 'C', language: 'en', publishedAt: Date.UTC(2026, 11, 1) })
    .returning()
    .all()[0]!.id
  const unit = db.insert(units).values({ courseId, title: 'U' }).returning().all()[0]!
  const deck = db.insert(decks).values({ name: 'D' }).returning().all()[0]!
  for (const [type, exercise] of Object.entries(rows)) {
    cardIdOf[type] = db
      .insert(cards)
      .values({
        deckId: deck.id,
        type: 'exercise',
        due: '2020-01-01T00:00:00.000Z',
        content: { exercise },
      } as never)
      .returning()
      .all()[0]!.id
  }
  lessonId = db
    .insert(lessons)
    .values({
      unitId: unit.id,
      title: 'L',
      type: 'practice',
      content: { cardIds: Object.values(cardIdOf) },
    } as never)
    .returning()
    .all()[0]!.id
  db.insert(enrollments)
    .values({ courseId, userId: owner.actorId, state: 'active', enrolledAt: Date.UTC(2026, 11, 1) })
    .run()
})

const get = async () => {
  const res = await lessonRoute.GET(owner.request(`/api/curriculum/lessons/${lessonId}`), {
    params: Promise.resolve({ id: String(lessonId) }),
  } as never)
  return (await res.json()) as { exercises: Served[] }
}

const practice = async (cardId: number, answer: unknown) => {
  const res = await practiceRoute.POST(
    owner.request('/api/curriculum/practice', {
      method: 'POST',
      json: { cardId, answer, pretest: true },
    }),
  )
  return (await res.json()) as { result: { score: number } }
}

describe('the lesson payload carries no key, for every exercise type', () => {
  it('covers every type the schema has', async () => {
    const view = await get()
    const types = (exerciseSchema.options as unknown[]).map(
      (o) => (o as { shape: { type: { value: string } } }).shape.type.value,
    )
    for (const type of types) {
      expect(
        view.exercises.some((e) => e.exercise.type === type),
        `no ${type} in the lesson`,
      ).toBe(true)
    }
  })

  it('withholds every key field on every type', async () => {
    const view = await get()
    for (const served of view.exercises) {
      const type = served.exercise.type as keyof typeof WITHHELD_FIELDS
      const revealed = (LESSON_REVEALS as Record<string, readonly string[]>)[type] ?? []
      for (const field of WITHHELD_FIELDS[type]) {
        if (revealed.includes(field)) continue
        expect(served.exercise[field], `${type}.${field} reached the lesson page`).toBeUndefined()
      }
      const wire = JSON.stringify(served.exercise)
      if (revealed.length === 0) expect(wire, type).not.toContain(KEY)
    }
  })

  it('keeps the self-check fields only where the lesson uses them', async () => {
    const view = await get()
    const by = (t: string) => view.exercises.find((e) => e.exercise.type === t)!.exercise
    expect(by('freetext').modelAnswer).toBe(KEY)
    expect(by('code').solution).toBe(KEY)
  })

  it('gives the same payload on every request, so a refetch cannot move the items', async () => {
    const a = await get()
    const b = await get()
    expect(JSON.stringify(a.exercises)).toBe(JSON.stringify(b.exercises))
  })
})

describe('a learner can still answer from the shuffled payload', () => {
  it('ordering and matching are graded against the stored card', async () => {
    const view = await get()
    const ordering = view.exercises.find((e) => e.exercise.type === 'ordering')!
    const items = ordering.exercise.items as string[]
    const right = ['first', 'second', 'third', 'fourth']
    const order = (texts: string[]) => ({ order: texts.map((t) => items.indexOf(t)), items: texts })
    expect((await practice(ordering.cardId, order(right))).result.score).toBe(1)
    expect(
      (await practice(ordering.cardId, order([...right].reverse()))).result.score,
    ).toBeLessThan(1)

    const matching = view.exercises.find((e) => e.exercise.type === 'matching')!
    const pairs = matching.exercise.pairs as { left: string; right: string }[]
    const named = (map: Record<string, string>) => ({
      pairs: pairs.map((p, l) => [l, pairs.findIndex((q) => q.right === map[p.left])]),
      named: pairs.map((p) => [p.left, map[p.left]]),
    })
    expect(
      (await practice(matching.cardId, named({ L1: 'R1', L2: 'R2', L3: 'R3' }))).result.score,
    ).toBe(1)
    expect(
      (await practice(matching.cardId, named({ L1: 'R2', L2: 'R1', L3: 'R3' }))).result.score,
    ).toBeLessThan(1)
  })

  it('an unreshaped answer from the full exercise (the review queue) still grades', async () => {
    const full = rows.ordering!.items as string[]
    const res = await practice(cardIdOf.ordering!, {
      order: [0, 1, 2, 3],
      items: full,
    })
    expect(res.result.score).toBe(1)
  })
})
