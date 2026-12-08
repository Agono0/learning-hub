/**
 * The ahead store's two reads are bounded (perf audit #3159, rows 1 and 2).
 *
 * The due count is one aggregate over the queue's own predicate, not the queue's rows; the window is
 * one count plus one page. These tests hold both to behaviour - a suspended card, a buried card and a
 * card in a learning step must not count - and hold the store to the shape with a source assertion,
 * because a reverted implementation that reads the rows and filters in JS would still pass the
 * behavioural half.
 */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { cards, decks, getDb, initDb } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ahead-bounded-')), 't.db')

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
/** A fixed clock: nothing here depends on when the suite runs. */
const NOW = new Date('2026-12-05T09:00:00.000Z')
const at = (ms: number) => new Date(ms).toISOString()

let store: typeof import('@/server/review-ahead-store')
let deckId: number

interface SeedCard {
  due: string
  suspended?: boolean
  buryUntil?: string | null
  learningStep?: number
}

function seed(rows: SeedCard[]): void {
  const db = getDb()
  for (const row of rows) {
    db.insert(cards)
      .values({
        deckId,
        type: 'basic',
        due: row.due,
        suspended: row.suspended ?? false,
        buryUntil: row.buryUntil ?? null,
        learningStep: row.learningStep ?? 0,
        content: { basic: { front: 'front', back: 'back' } } as never,
      })
      .run()
  }
}

beforeAll(async () => {
  await initDb({ path: process.env.LEARNING_HUB_DB })
  store = await import('@/server/review-ahead-store')
  deckId = getDb().insert(decks).values({ name: 'Ahead bounded' }).returning().all()[0]!.id
})

beforeEach(() => {
  getDb().delete(cards).run()
})

describe('the due count', () => {
  it('counts by the queue\u2019s own rule without reading the queue', () => {
    seed([
      // Due and active: counted.
      { due: at(NOW.getTime() - HOUR) },
      // Suspended: not counted, exactly as `dueQueueSelector` skips it.
      { due: at(NOW.getTime() - HOUR), suspended: true },
      // Buried into the future: not counted.
      { due: at(NOW.getTime() - HOUR), buryUntil: at(NOW.getTime() + DAY) },
      // Buried, but the bury has passed: counted again.
      { due: at(NOW.getTime() - HOUR), buryUntil: at(NOW.getTime() - HOUR) },
      // Not due yet: not counted.
      { due: at(NOW.getTime() + DAY) },
    ])

    const view = store.readAhead(NOW, 3, store.INSTALL_WIDE_SCOPE)

    expect(view.dueCount).toBe(2)
    expect(view.plan).toEqual({ ok: false, reason: 'queue_not_empty' })
    // Nothing in the window is read when the queue is not empty.
    expect(view.windowTotal).toBe(0)
    expect(view.shown).toBe(0)
    expect(view.deckIds).toEqual({})
  })
})

describe('the window', () => {
  it('counts every card in the window but sends at most the page', () => {
    const tomorrow = at(NOW.getTime() + DAY)
    const dayAfter = at(NOW.getTime() + 2 * DAY)
    seed([
      ...Array.from({ length: 250 }, () => ({ due: tomorrow })),
      ...Array.from({ length: 3 }, () => ({ due: dayAfter })),
    ])

    const view = store.readAhead(NOW, 3, store.INSTALL_WIDE_SCOPE)

    expect(view.dueCount).toBe(0)
    expect(view.windowTotal).toBe(253)
    expect(view.shown).toBe(store.AHEAD_MAX_ROWS)
    expect(view.shown).toBe(200)
    expect(Object.keys(view.deckIds)).toHaveLength(200)
    const plan = view.plan
    if (!plan.ok) throw new Error(`expected a plan, got ${plan.reason}`)
    expect(plan.cards).toHaveLength(200)
    // The price and the borrowed days are stated for the cards the screen was given.
    expect(plan.days.reduce((sum, day) => sum + day.count, 0)).toBe(200)
  })

  it('leaves out suspended, buried and mid-learning cards', () => {
    const tomorrow = at(NOW.getTime() + DAY)
    seed([
      { due: tomorrow },
      { due: tomorrow, suspended: true },
      { due: tomorrow, buryUntil: at(NOW.getTime() + DAY) },
      { due: tomorrow, learningStep: 2 },
    ])

    const view = store.readAhead(NOW, 3, store.INSTALL_WIDE_SCOPE)

    expect(view.windowTotal).toBe(1)
    expect(view.shown).toBe(1)
  })

  it('puts the last instant of the window inside it and the next one outside', () => {
    // A one-day window ends at midnight UTC after tomorrow, matching `endOfWindow` in the planner.
    seed([{ due: '2026-12-06T23:30:00.000Z' }, { due: '2026-12-07T00:30:00.000Z' }])

    const view = store.readAhead(NOW, 1, store.INSTALL_WIDE_SCOPE)

    expect(view.windowTotal).toBe(1)
    expect(view.shown).toBe(1)
    const plan = view.plan
    if (!plan.ok) throw new Error(`expected a plan, got ${plan.reason}`)
    expect(plan.days).toEqual([{ day: '2026-12-06', count: 1 }])
  })

  it('refuses an out-of-bounds window without reading it', () => {
    seed([{ due: at(NOW.getTime() + DAY) }])

    const view = store.readAhead(NOW, 9, store.INSTALL_WIDE_SCOPE)

    expect(view.plan).toEqual({ ok: false, reason: 'bad_window' })
    expect(view.windowTotal).toBe(0)
    expect(view.shown).toBe(0)
  })
})

describe('the store is written to stay bounded', () => {
  const source = () => readFileSync(join(__dirname, '../src/server/review-ahead-store.ts'), 'utf8')

  it('no longer reads the queue to count it', () => {
    const text = source()
    // The doc comment names the selector it mirrors; the code may not import or call it.
    const code = text
      .split('\n')
      .filter((line) => !line.trim().startsWith('*') && !line.trim().startsWith('/*'))
      .join('\n')
    expect(code).not.toContain('dueQueueSelector')
    expect(text).toContain('count(*)')
  })

  it('asks the database for one page of window rows', () => {
    const text = source()
    expect(text).toContain('.limit(AHEAD_MAX_ROWS)')
    expect(text).toContain('export const AHEAD_MAX_ROWS')
  })
})
