/**
 * The held-event queue as a listener on the stream (spec 26 LSYN-030).
 *
 * Two properties decide this file. An event whose item has not arrived is held, and it is released
 * when the item does arrive, read from the stream rather than from a table scan. And a listener
 * that lost its place says so: no cursor while the stream holds history is reported, and a cursor
 * ahead of the stream restarts from the beginning rather than from the newest row, because a
 * replay is a no-op and a skip is a lost held event.
 */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-held-events-')), 't.db')

type Listener = typeof import('@/server/nearby/held-event-listener')
let L: Listener
let repo: (typeof import('@learning-hub/db'))['syncEventsRepo']
let cursors: (typeof import('@learning-hub/db'))['syncCursorsRepo']
let HeldEventQueue: (typeof import('@learning-hub/core'))['HeldEventQueue']
let db: import('@learning-hub/db').LearningHubDB

beforeAll(async () => {
  L = await import('@/server/nearby/held-event-listener')
  const mod = await import('@learning-hub/db')
  repo = mod.syncEventsRepo
  cursors = mod.syncCursorsRepo
  db = mod.getDb()
  HeldEventQueue = (await import('@learning-hub/core')).HeldEventQueue
})

let seq = 0
function appendEvent(itemId: string) {
  seq += 1
  repo.appendSyncEvent(
    {
      id: `evt-${itemId}-${seq}`,
      kind: 'remote_change',
      subjectTable: 'user_settings',
      subjectId: itemId,
      changed: ['theme'],
      peerId: 'peer-a',
      hlc: seq,
      at: 5_000 + seq,
    },
    { db },
  )
}

function presentRow(id: string) {
  db.$client
    .prepare('INSERT INTO "user_settings" ("id", "updated_at") VALUES (?, ?)')
    .run(id, 1_000)
}

beforeEach(() => {
  cursors.clearSyncCursor(L.HELD_EVENTS_LISTENER, { db })
})

describe('held events on the stream', () => {
  it('holds an event whose item is not here and releases it when the item arrives', () => {
    presentRow('row-a')
    appendEvent('row-missing')
    const queue = new HeldEventQueue()

    const first = L.pollHeldEvents({ queue, db, at: 1 })
    expect(first.released).toHaveLength(0)
    expect(first.stillHeld).toBeGreaterThan(0)
    expect(queue.heldItemIds()).toContain('row-missing')

    // The row arrives the way it really does: as another change in the stream.
    presentRow('row-missing')
    appendEvent('row-missing')
    const second = L.pollHeldEvents({ queue, db, at: 2 })
    expect(second.released.map((event) => event.itemId)).toContain('row-missing')
    expect(queue.heldItemIds()).not.toContain('row-missing')
  })

  it('reports a missing cursor instead of resuming at the newest event', () => {
    appendEvent('row-b')
    const queue = new HeldEventQueue()
    const poll = L.pollHeldEvents({ queue, db, at: 3 })
    expect(poll.gap?.reason).toBe('cursor-missing')
    // It read from the start, so the events already in the stream were seen, not skipped.
    expect(poll.cursor).not.toBeNull()
  })

  it('reports a cursor ahead of the stream and restarts from the beginning', () => {
    appendEvent('row-c')
    const queue = new HeldEventQueue()
    cursors.writeSyncCursor(L.HELD_EVENTS_LISTENER, 'seq:9999', 4, { db })
    const poll = L.pollHeldEvents({ queue, db, at: 4 })
    expect(poll.gap?.reason).toBe('cursor-ahead-of-stream')
    expect(poll.gap?.fromCursor).toBe('seq:9999')
    // Nothing was skipped: the poll read the stream from the start and committed a real cursor.
    expect(poll.pages).toBeGreaterThan(0)
    expect(cursors.readSyncCursor(L.HELD_EVENTS_LISTENER, { db })).toBe(poll.cursor)
  })
})
