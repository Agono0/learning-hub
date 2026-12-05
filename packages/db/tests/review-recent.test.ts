/**
 * Review-session latency: the hypercorrection input is scoped to the cards in play,
 * so a session's cost follows the queue instead of the whole review history.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { LearningHubDB } from '../src/index'
import { revlog, revlogUndos } from '../src/schema'

async function setup(): Promise<LearningHubDB> {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'review-recent-')), 'db.sqlite') })
}

/** revlog ids are epoch ms; each call moves the clock so `max(id)` is the newest review. */
let clock = 1_760_000_000_000
function seed(db: LearningHubDB, cardId: number, rating: number, reviewedAt: string): number {
  clock += 1000
  db.insert(revlog)
    .values({
      id: clock,
      cardId,
      rating,
      state: 2,
      elapsedDays: 0,
      scheduledDays: 1,
      timeMs: 0,
      confidence: 1,
      reviewedAt,
    })
    .run()
  return clock
}

describe('latestActiveRevlogByCard', () => {
  it('returns the latest active review for the cards in play only', async () => {
    const db = await setup()
    const { latestActiveRevlogByCard } = await import('../src/repos/review-recent')
    seed(db, 1, 3, '2026-11-01T10:00:00.000Z')
    seed(db, 1, 4, '2026-11-02T10:00:00.000Z')
    seed(db, 2, 1, '2026-11-02T11:00:00.000Z')
    // Card 3 is not in the queue: its history must not be returned.
    seed(db, 3, 2, '2026-11-02T12:00:00.000Z')

    const scoped = latestActiveRevlogByCard([1, 2], { db })
    expect([...scoped.keys()].sort()).toEqual([1, 2])
    expect(scoped.get(1)!.rating).toBe(4)
    expect(scoped.get(2)!.rating).toBe(1)
  })

  it('skips an undone review and reports the one before it', async () => {
    const db = await setup()
    const { latestActiveRevlogByCard } = await import('../src/repos/review-recent')
    seed(db, 7, 3, '2026-11-01T09:00:00.000Z')
    const undone = seed(db, 7, 1, '2026-11-02T09:00:00.000Z')
    db.insert(revlogUndos).values({ revlogId: undone, cardId: 7 }).run()

    const map = latestActiveRevlogByCard([7], { db })
    expect(map.get(7)!.rating).toBe(3)
    expect(map.get(7)!.reviewed_at).toBe('2026-11-01T09:00:00.000Z')
  })

  it('an empty queue touches nothing and returns an empty map', async () => {
    const db = await setup()
    const { latestActiveRevlogByCard } = await import('../src/repos/review-recent')
    seed(db, 1, 3, '2026-11-01T10:00:00.000Z')
    expect(latestActiveRevlogByCard([], { db }).size).toBe(0)
  })

  it('dedupes repeated ids instead of returning duplicates', async () => {
    const db = await setup()
    const { latestActiveRevlogByCard } = await import('../src/repos/review-recent')
    seed(db, 4, 3, '2026-11-01T10:00:00.000Z')
    expect([...latestActiveRevlogByCard([4, 4, 4], { db }).keys()]).toEqual([4])
  })

  it('chunks a queue larger than the bound-variable chunk size', async () => {
    const db = await setup()
    const { latestActiveRevlogByCard } = await import('../src/repos/review-recent')
    const ids = Array.from({ length: 620 }, (_, i) => i + 1)
    for (const id of ids) seed(db, id, 3, '2026-11-01T10:00:00.000Z')
    const map = latestActiveRevlogByCard(ids, { db })
    expect(map.size).toBe(620)
    expect(map.get(620)!.rating).toBe(3)
  })

  it('reads a queue of exactly the chunk size in one pass and keeps every card', async () => {
    const db = await setup()
    const { latestActiveRevlogByCard } = await import('../src/repos/review-recent')
    const ids = Array.from({ length: 500 }, (_, i) => i + 1)
    for (const id of ids) seed(db, id, 3, '2026-11-01T10:00:00.000Z')
    const map = latestActiveRevlogByCard(ids, { db })
    expect(map.size).toBe(500)
    expect(map.get(1)!.rating).toBe(3)
    expect(map.get(500)!.rating).toBe(3)
  })
})
