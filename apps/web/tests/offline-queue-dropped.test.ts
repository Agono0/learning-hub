/**
 * The queue's report of what it had to drop (#5036).
 *
 * The caps are the contract: past them the oldest write goes, because the newest work is what the
 * person just did. What was missing is the telling - the queue now records every write it drops and
 * the settings section paints the count and what went, so a dropped edit is never a silent one.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  MAX_DROPPED_KEPT,
  MAX_QUEUE_AGE_MS,
  MAX_QUEUED_WRITES,
  clearDropped,
  enqueueWrite,
  loadDropped,
  pruneQueue,
  recordDropped,
  type QueueStorage,
} from '../src/lib/offline-queue'

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')

function memoryStorage(): QueueStorage {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  }
}

const write = (n: number) => ({ path: `/api/notes/${n}`, method: 'PATCH' as const, body: { n } })

describe('what the offline queue drops', () => {
  it('records the write it drops past the cap, with the reason', () => {
    const storage = memoryStorage()
    const now = 1_000
    for (let n = 0; n < MAX_QUEUED_WRITES; n++) enqueueWrite(write(n), storage, now)
    expect(loadDropped(storage)).toHaveLength(0)

    enqueueWrite(write(MAX_QUEUED_WRITES), storage, now)
    const dropped = loadDropped(storage)
    expect(dropped).toHaveLength(1)
    // The oldest went, not the newest: the work the person just did is the work that survives.
    expect(dropped[0]).toMatchObject({ path: '/api/notes/0', reason: 'writes', droppedAt: now })
  })

  it('keeps the newest twenty and forgets the rest', () => {
    const storage = memoryStorage()
    for (let n = 0; n < MAX_DROPPED_KEPT + 5; n++) {
      recordDropped([{ ...write(n), id: `q-${n}`, createdAt: 0, attempts: 0 }], 'bytes', storage, n)
    }
    const dropped = loadDropped(storage)
    expect(dropped).toHaveLength(MAX_DROPPED_KEPT)
    expect(dropped[dropped.length - 1]!.path).toBe(`/api/notes/${MAX_DROPPED_KEPT + 4}`)
    expect(dropped[0]!.path).toBe('/api/notes/5')
  })

  it('records a write too old to replay as expired', () => {
    const storage = memoryStorage()
    const old = 1_000
    enqueueWrite(write(1), storage, old)
    pruneQueue(storage, old + MAX_QUEUE_AGE_MS + 1)
    expect(loadDropped(storage)).toMatchObject([{ path: '/api/notes/1', reason: 'expired' }])
  })

  it('clears the report without touching the queue', () => {
    const storage = memoryStorage()
    enqueueWrite(write(1), storage, 1_000)
    recordDropped([{ ...write(2), id: 'q-2', createdAt: 0, attempts: 0 }], 'writes', storage, 1_000)
    clearDropped(storage)
    expect(loadDropped(storage)).toHaveLength(0)
  })

  it('reaches a person: the settings section paints the count and what was dropped', () => {
    const section = readFileSync(
      join(WEB, 'app', 'settings', 'sections', 'OfflineQueueSection.tsx'),
      'utf8',
    )
    expect(section).toContain('loadDropped()')
    expect(section).toContain("t('s39.offq.dropped.title', { count: dropped.length })")
    expect(section).toContain('data-testid="offline-queue-dropped"')
  })
})
