/**
 * The ahead offer's due count is asked as an aggregate instead of read row by row (#3159). Two
 * things have to stay true for that to be safe, and this file is where they are held:
 *
 *   1. the count is the queue's own definition (`dueQueueSelector`), boundary rows included;
 *   2. skipping the 8-day window read on a non-empty queue changes nothing the route can return.
 */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { and, gt, lt, lte } from 'drizzle-orm'
import { cards, decks, getDb } from '@learning-hub/db'
import { dueQueueSelector } from '@learning-hub/core/fsrs'
import { planAheadSession } from '@learning-hub/core/review/ahead'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ahead-count-')), 't.db')

const DAY = 86_400_000
const NOW = new Date('2026-12-05T12:00:00.000Z')
const NOW_ISO = NOW.toISOString()

let store: typeof import('@/server/review-ahead-store')
let ahead: typeof import('@/server/handlers/review/ahead/route')
let owner: TestOwner
let deckId: number

function seedCard(
  offsetDays: number,
  extra: { suspended?: boolean; buryUntil?: string | null } = {},
): number {
  return getDb()
    .insert(cards)
    .values({
      deckId,
      type: 'basic',
      content: { front: `front ${offsetDays}`, back: 'back' } as never,
      tags: [],
      suspended: extra.suspended ?? false,
      buryUntil: extra.buryUntil ?? null,
      due: new Date(NOW.getTime() + offsetDays * DAY).toISOString(),
      state: 2,
    })
    .returning()
    .all()[0]!.id
}

/** The rows the store used to read to count the queue, for a selector to agree with. */
function dueRowsAsTheQueueSeesThem() {
  return getDb()
    .select({
      id: cards.id,
      due: cards.due,
      suspended: cards.suspended,
      buryUntil: cards.buryUntil,
    })
    .from(cards)
    .where(lte(cards.due, NOW_ISO))
    .all()
}

beforeAll(async () => {
  owner = await makeTestOwner()
  store = await import('@/server/review-ahead-store')
  ahead = await import('@/server/handlers/review/ahead/route')
  deckId = getDb()
    .insert(decks)
    .values({ name: 'ahead-count', createdAt: NOW_ISO, updatedAt: NOW_ISO } as never)
    .returning()
    .all()[0]!.id
})

beforeEach(() => {
  getDb().delete(cards).run()
})

describe('the count is the queue definition, not a second one', () => {
  it('agrees with dueQueueSelector at every library size, boundary rows included', () => {
    for (const size of [200, 1000, 5000]) {
      getDb().delete(cards).run()
      for (let i = 0; i < size; i++) {
        const edge = i % 23
        if (edge === 0)
          seedCard(0) // due exactly at `now`
        else if (edge === 1)
          seedCard(-1, { suspended: true }) // due, suspended
        else if (edge === 2)
          seedCard(-1, { buryUntil: NOW_ISO }) // buried until exactly now
        else if (edge === 3)
          seedCard(-1, { buryUntil: new Date(NOW.getTime() + DAY).toISOString() })
        else if (edge === 4)
          seedCard(-1, { buryUntil: new Date(NOW.getTime() - DAY).toISOString() })
        else if (edge === 5)
          seedCard(1) // not due yet
        else seedCard(-1 - (i % 30))
      }
      const expected = dueQueueSelector(dueRowsAsTheQueueSeesThem(), NOW).length
      expect(store.readAhead(NOW, 7).dueCount, `size ${size}`).toBe(expected)
    }
  })

  it('counts a card buried until exactly now, and not one buried past it', () => {
    seedCard(-1, { buryUntil: NOW_ISO })
    seedCard(-1, { buryUntil: new Date(NOW.getTime() + 1).toISOString() })
    expect(store.readAhead(NOW, 7).dueCount).toBe(1)
  })
})

describe('a backlog answers the same refusal without reading the window', () => {
  it('refuses with the queue count and no plan rows', () => {
    seedCard(-1)
    seedCard(-3)
    seedCard(2)
    const view = store.readAhead(NOW, 7)
    expect(view.dueCount).toBe(2)
    expect(view.plan).toEqual({ ok: false, reason: 'queue_not_empty' })
    expect(view.deckIds).toEqual({})
  })

  it('the route returns the same refusal payload it always did', async () => {
    seedCard(-1)
    seedCard(1)
    const res = await ahead.GET(owner.request('/api/review/ahead?days=7'))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      ok: false,
      dueCount: 1,
      windowDays: 7,
      reason: 'queue_not_empty',
    })
  })

  it('still refuses a bad window on a backlog, with the queue reason first', () => {
    seedCard(-1)
    expect(store.readAhead(NOW, 30).plan).toEqual({ ok: false, reason: 'queue_not_empty' })
  })
})

describe('an empty queue still plans exactly as the row-by-row read did', () => {
  it('matches the window read and the plan built from it', () => {
    seedCard(1)
    seedCard(2)
    seedCard(4)
    seedCard(20) // outside the 8-day slice
    seedCard(1, { suspended: true })

    // The reference: the same window query the store runs, and the plan built from its rows.
    const windowRows = getDb()
      .select({
        id: cards.id,
        deckId: cards.deckId,
        due: cards.due,
        suspended: cards.suspended,
        buryUntil: cards.buryUntil,
        learningStep: cards.learningStep,
        content: cards.content,
      })
      .from(cards)
      .where(
        and(gt(cards.due, NOW_ISO), lt(cards.due, new Date(NOW.getTime() + 8 * DAY).toISOString())),
      )
      .all()
    const rows = windowRows.map((r) => ({
      id: r.id,
      deckId: r.deckId,
      due: r.due,
      suspended: r.suspended,
      buryUntil: r.buryUntil,
      learningStep: r.learningStep,
      front:
        r.content && typeof r.content === 'object'
          ? (((r.content as Record<string, unknown>).front as string) ?? '')
          : '',
    }))
    const deckIds: Record<number, number> = {}
    for (const row of rows) deckIds[row.id] = row.deckId

    const view = store.readAhead(NOW, 7)
    expect(view.dueCount).toBe(0)
    expect(view.deckIds).toEqual(deckIds)
    expect(view.plan).toEqual(planAheadSession({ rows, now: NOW, windowDays: 7, dueCount: 0 }))
  })

  it('keeps the empty-queue route payload intact', async () => {
    seedCard(1)
    seedCard(2)
    const json = (await (
      await ahead.GET(owner.request('/api/review/ahead?days=3'))
    ).json()) as Record<string, unknown>
    expect(json.ok).toBe(true)
    expect(json.dueCount).toBe(0)
    expect(json.windowDays).toBe(3)
    expect((json.cards as { deckId: number | null }[]).every((c) => c.deckId === deckId)).toBe(true)
  })
})

describe('the count query and the selector cannot drift on an empty table', () => {
  it('returns zero and plans nothing ahead', () => {
    const view = store.readAhead(NOW, 3)
    expect(view.dueCount).toBe(0)
    expect(view.plan).toEqual({ ok: false, reason: 'nothing_ahead' })
    expect(view.deckIds).toEqual({})
  })
})
