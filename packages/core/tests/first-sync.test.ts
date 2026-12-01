/**
 * First sync of a large library (spec 26, LSYN-062): newest first, progress in
 * items, and a resume that keeps the same order.
 */
import { describe, expect, it } from 'vitest'
import {
  FIRST_SYNC_PAGE_SIZE,
  firstSyncOrder,
  firstSyncProgress,
  planFirstSyncChunks,
  resumeFirstSyncChunks,
  type SyncItemMeta,
} from '../src'

const items: SyncItemMeta[] = [
  { id: 'old-1', updatedAt: 1000 },
  { id: 'new-1', updatedAt: 9000 },
  { id: 'mid-1', updatedAt: 5000 },
  { id: 'new-2', updatedAt: 9000 },
]

describe('first sync ordering (LSYN-062 rule 1)', () => {
  it('puts the most recently changed items first', () => {
    expect(firstSyncOrder(items).map((i) => i.id)).toEqual(['new-1', 'new-2', 'mid-1', 'old-1'])
  })

  it('breaks ties by id, so a plan can be replayed exactly', () => {
    const twice = [firstSyncOrder(items), firstSyncOrder([...items].reverse())]
    expect(twice[0]).toEqual(twice[1])
  })

  it('does not mutate the caller list', () => {
    const copy = [...items]
    planFirstSyncChunks(copy)
    expect(copy).toEqual(items)
  })
})

describe('first sync chunks', () => {
  it('pages newest first and keeps every item exactly once', () => {
    const many: SyncItemMeta[] = Array.from({ length: 5 }, (_, i) => ({
      id: `item-${i}`,
      updatedAt: i * 100,
    }))
    const chunks = planFirstSyncChunks(many, { pageSize: 2 })
    expect(chunks).toHaveLength(3)
    expect(chunks[0]!.map((i) => i.id)).toEqual(['item-4', 'item-3'])
    expect(
      chunks
        .flat()
        .map((i) => i.id)
        .sort(),
    ).toEqual(many.map((i) => i.id).sort())
  })

  it('defaults to the page size and treats a silly page size as one', () => {
    const many: SyncItemMeta[] = Array.from({ length: FIRST_SYNC_PAGE_SIZE + 1 }, (_, i) => ({
      id: `i-${i}`,
      updatedAt: i,
    }))
    expect(planFirstSyncChunks(many)).toHaveLength(2)
    expect(planFirstSyncChunks(many, { pageSize: 0 })).toHaveLength(FIRST_SYNC_PAGE_SIZE + 1)
  })
})

describe('resuming a first sync (LSYN-062 rule 3)', () => {
  it('sends the rest of the same newest-first plan', () => {
    const plan = planFirstSyncChunks(items, { pageSize: 2 })
    const rest = resumeFirstSyncChunks(plan, 1)
    expect(rest).toEqual([plan[1]])
    expect(rest[0]!.map((i) => i.id)).toEqual(['mid-1', 'old-1'])
  })

  it('clamps a nonsense completed count instead of throwing', () => {
    const plan = planFirstSyncChunks(items, { pageSize: 2 })
    expect(resumeFirstSyncChunks(plan, -5)).toHaveLength(2)
    expect(resumeFirstSyncChunks(plan, 99)).toEqual([])
  })
})

describe('first sync progress (LSYN-062 rule 2)', () => {
  it('counts items and never reports done early', () => {
    expect(firstSyncProgress({ totalItems: 200, movedItems: 199 })).toEqual({
      mode: 'first-sync',
      movedItems: 199,
      totalItems: 200,
      percent: 99,
      done: false,
    })
    expect(firstSyncProgress({ totalItems: 200, movedItems: 200 }).done).toBe(true)
    expect(firstSyncProgress({ totalItems: 200, movedItems: 200 }).percent).toBe(100)
  })

  it('treats an empty library as complete, not as zero percent', () => {
    expect(firstSyncProgress({ totalItems: 0, movedItems: 0 })).toMatchObject({
      percent: 100,
      done: true,
    })
  })

  it('clamps a moved count above the total', () => {
    expect(firstSyncProgress({ totalItems: 10, movedItems: 40 }).movedItems).toBe(10)
  })
})
