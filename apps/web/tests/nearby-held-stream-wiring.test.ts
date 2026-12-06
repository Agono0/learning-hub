/**
 * /api/nearby/events carries the held-event listener's verdict (spec 26 LSYN-030).
 *
 * Main landed the stream and the nearby panel but nothing told a person when this device fell
 * behind the stream and missed changes from another device. The route now runs the listener and
 * reports what it found; the panel shows it. This test fails if the route stops calling the
 * listener, because `heldStream` would no longer be in the answer at all.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-held-stream-')), 't.db')

import { ownerHeaders } from './helpers/principal'

function ownerRequest(url: string): Request {
  return new Request(url, { headers: ownerHeaders() })
}

type EventsRoute = typeof import('@/server/handlers/nearby/events/route')
type Db = typeof import('@learning-hub/db')

let H: EventsRoute
let dbm: Db

beforeAll(async () => {
  H = await import('@/server/handlers/nearby/events/route')
  dbm = await import('@learning-hub/db')
  dbm.syncEventsRepo.appendSyncEvents(
    Array.from({ length: 3 }, (_, index) => ({
      id: `held-evt-${index}`,
      kind: 'remote_change',
      subjectTable: 'notes',
      subjectId: `note-${index}`,
      changed: [],
      peerId: 'peer-b',
      hlc: index,
      // A realistic timestamp: `2_000 + index` is 1970, and the history sweep that rides the
      // same poll deleted every event before the second read, so the file was testing the sweep.
      at: Date.now() - 60_000 + index,
    })),
  )
})

async function get(query = '?limit=1') {
  const res = await H.GET(ownerRequest(`http://localhost/api/nearby/events${query}`))
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}

describe('GET /api/nearby/events runs the held-event listener', () => {
  it('answers with heldStream and moves the listener cursor, so a caller can tell the listener ran', async () => {
    expect(dbm.syncCursorsRepo.readSyncCursor('held-events')).toBeNull()
    const { status, body } = await get()
    expect(status).toBe(200)
    // The wiring itself: remove the pollHeldEvents call and neither of these holds - the cursor
    // stays null and the gap is never reported.
    expect(body.heldStream).toBeDefined()
    expect(dbm.syncCursorsRepo.readSyncCursor('held-events')).not.toBeNull()
    const held = body.heldStream as { gap: string | null; stillHeld: number; released: number }
    expect(typeof held.stillHeld).toBe('number')
    expect(typeof held.released).toBe('number')
  })

  it('does not call a first run a loss', async () => {
    // No stored cursor and a non-empty stream is the first run. The listener replays from the
    // start, which skips nothing, so nobody is told their changes went missing.
    const { body } = await get()
    const held = body.heldStream as { gap: string | null }
    expect(held.gap).toBeNull()
  })

  it('reports a gap when the listener is ahead of the stream, which is how a restored database looks', async () => {
    dbm.syncCursorsRepo.writeSyncCursor('held-events', 'seq:9999', Date.now())
    const { body } = await get()
    const held = body.heldStream as { gap: string | null }
    expect(held.gap).toBe('cursor-ahead-of-stream')
  })
})
