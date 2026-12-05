/**
 * The ahead store reads the two queues the offer needs (spec 10.61 SAH-001) without materialising
 * card rows it does not use: the due count is one SQL count, and card content is read for the cards
 * the offer carries rather than for every card inside the window.
 *
 * The count has to stay equal to the review queue's own selector, so that is asserted against
 * `dueQueueSelector` on the same rows rather than trusted to a copied predicate.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { cards, decks, getDb } from '@learning-hub/db'
import { dueQueueSelector } from '@learning-hub/core/fsrs'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ahead-store-')), 't.db')

const DAY = 86_400_000

let store: typeof import('@/server/review-ahead-store')
let owner: TestOwner
let deckId: number

function seedCard(
  offsetMs: number,
  extra: {
    suspended?: boolean
    buryUntil?: string | null
    learningStep?: number
    front?: string
  } = {},
): number {
  return getDb()
    .insert(cards)
    .values({
      deckId,
      type: 'basic',
      content: { front: extra.front ?? `front ${offsetMs}`, back: 'back' } as never,
      tags: [],
      suspended: extra.suspended ?? false,
      buryUntil: extra.buryUntil ?? null,
      due: new Date(Date.now() + offsetMs).toISOString(),
      stability: 10,
      difficulty: 5,
      elapsedDays: 5,
      scheduledDays: 10,
      reps: 4,
      lapses: 0,
      state: 2,
      lastReview: new Date(Date.now() - 5 * DAY).toISOString(),
      learningStep: extra.learningStep ?? 0,
    })
    .returning()
    .all()[0]!.id
}

beforeAll(async () => {
  owner = await makeTestOwner()
  store = await import('@/server/review-ahead-store')
  deckId = getDb()
    .insert(decks)
    .values({ name: 'Ahead', userId: owner.id } as never)
    .returning()
    .all()[0]!.id
})

beforeEach(() => {
  getDb().delete(cards).run()
})

describe('readAhead', () => {
  it('counts due cards the way the review queue does', () => {
    const now = new Date()
    seedCard(-DAY)
    seedCard(-1_000)
    seedCard(-DAY, { suspended: true })
    seedCard(-DAY, { buryUntil: new Date(now.getTime() + DAY).toISOString() })
    seedCard(-DAY, { buryUntil: new Date(now.getTime() - DAY).toISOString() })
    seedCard(DAY)

    const rows = getDb()
      .select({
        id: cards.id,
        due: cards.due,
        suspended: cards.suspended,
        buryUntil: cards.buryUntil,
      })
      .from(cards)
      .all()

    expect(store.readAhead(now, 7).dueCount).toBe(dueQueueSelector(rows, now).length)
    expect(store.readAhead(now, 7).dueCount).toBe(3)
  })

  it('reads content only for the cards the offer carries, and keeps the front', () => {
    const carried = seedCard(DAY, { front: 'carried' })
    seedCard(2 * DAY)
    seedCard(3 * DAY)

    const view = store.readAhead(new Date(), 1)
    expect(view.plan.ok).toBe(true)
    if (!view.plan.ok) return
    expect(view.plan.cards.map((c) => c.id)).toEqual([carried])
    expect((view.plan.cards[0] as { front?: string }).front).toBe('carried')
    expect(view.deckIds[carried]).toBe(deckId)
  })

  it('leaves cards outside the window and mid-learning cards out of the offer', () => {
    seedCard(DAY)
    seedCard(2 * DAY, { learningStep: 2 })
    seedCard(30 * DAY)
    const view = store.readAhead(new Date(), 7)
    expect(view.plan.ok).toBe(true)
    if (!view.plan.ok) return
    expect(view.plan.cards).toHaveLength(1)
  })
})
