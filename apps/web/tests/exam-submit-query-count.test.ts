/**
 * How many queries an exam submit costs.
 *
 * The submit path grades a paper the user just finished, so it runs on the hot path of
 * the exam screen. It used to look up each card on the paper with its own query, which
 * made a 40-question exam 40 round trips into SQLite. This counts the queries the
 * handler actually issues against `cards` and fails if that number tracks the paper
 * size instead of staying at one.
 *
 * The count is real: better-sqlite3's `trace` hook fires for every statement the
 * driver runs, so a re-introduced per-row lookup shows up here as a bigger number, not
 * as a slower test.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cards, decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-qcount-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let route: typeof import('@/server/handlers/curriculum/exam/route')
let owner: TestOwner
let deckId = 0
const cardIds: number[] = []

interface RawClient {
  prepare: (sql: string) => unknown
}

interface Statement {
  all?: (...args: unknown[]) => unknown
  get?: (...args: unknown[]) => unknown
  run?: (...args: unknown[]) => unknown
}

/**
 * Every statement the driver executes while `run` is in flight.
 *
 * better-sqlite3 no longer exposes a `trace` event, so this wraps `prepare` and counts
 * the calls that actually run the statement. Counting executions rather than
 * preparations is the honest number: a prepared statement reused forty times is still
 * forty trips into the database.
 */
async function countQueries<T>(
  run: () => Promise<T>,
  match: (sql: string) => boolean,
): Promise<{ result: T; count: number; statements: string[] }> {
  const client = (getDb() as unknown as { $client: RawClient }).$client
  const original = client.prepare
  const statements: string[] = []

  // Drizzle configures the statement (`raw()`, `pluck()`) before running it, and those
  // calls return the statement itself. Wrapping only the first object would miss every
  // execution, so anything that comes back looking like a statement is wrapped again.
  const wrap = (statement: Statement, sql: string): Statement =>
    new Proxy(statement as object, {
      get(target, prop) {
        if (prop === 'all' || prop === 'get' || prop === 'run') {
          const fn = (target as Record<string, unknown>)[prop as string]
          if (typeof fn !== 'function') return fn
          return (...args: unknown[]) => {
            if (match(sql)) statements.push(sql)
            return (fn as (...a: unknown[]) => unknown).apply(target, args)
          }
        }
        const value = Reflect.get(target, prop, target)
        if (typeof value !== 'function') return value
        return (...args: unknown[]) => {
          const out = (value as (...a: unknown[]) => unknown).apply(target, args)
          return out && typeof out === 'object' && ('all' in out || 'get' in out || 'run' in out)
            ? wrap(out as Statement, sql)
            : out
        }
      },
    })

  client.prepare = function patched(this: unknown, sql: string) {
    return wrap(original.call(this, sql) as Statement, sql)
  }
  try {
    const result = await run()
    return { result, count: statements.length, statements }
  } finally {
    client.prepare = original
  }
}

const readsCards = (sql: string) => /^\s*select/i.test(sql) && /\bfrom\s+["`]?cards\b/i.test(sql)

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  route = await import('@/server/handlers/curriculum/exam/route')
  deckId = getDb().insert(decks).values({ name: 'Query count deck' }).returning().all()[0]!.id
  for (let i = 0; i < 40; i++) {
    const card = getDb()
      .insert(cards)
      .values({
        deckId,
        type: 'basic',
        due: '2020-01-01T00:00:00.000Z',
        stability: 12.5,
        difficulty: 4.25,
        content: { basic: { front: `q${i}`, back: 'a' } } as never,
      })
      .returning()
      .all()[0]!
    cardIds.push(card.id)
  }
})

const submit = (results: Array<{ cardId: number; outcome: number }>) =>
  route.POST(
    owner.request('/api/curriculum/exam', {
      method: 'POST',
      json: { action: 'submit', results },
    }),
  )

describe('exam submit query count', () => {
  it('reads the paper in one query, not one per card', async () => {
    const results = cardIds.map((cardId) => ({ cardId, outcome: 1 }))
    const { result, count } = await countQueries(() => submit(results), readsCards)
    expect(result.status).toBe(200)
    expect(count, `${count} card reads for ${results.length} results`).toBe(1)
  })

  it('still answers 200 for a small paper', async () => {
    const { result } = await countQueries(
      () => submit([{ cardId: cardIds[0]!, outcome: 1 }]),
      readsCards,
    )
    expect(result.status).toBe(200)
  })

  it('does not read cards when there is nothing to grade', async () => {
    const { result, count } = await countQueries(() => submit([]), readsCards)
    // An empty paper is a 400 before any read; the point is that no per-card loop ran.
    expect(result.status).toBe(400)
    expect(count).toBe(0)
  })
})
