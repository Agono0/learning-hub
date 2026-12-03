/**
 * /api/nearby/history (spec 26 LSYN-030, folder 41 storage pressure rule 3).
 *
 * The endpoint exists so a person can see what the sync history costs and forget it on demand.
 * Clearing is a history action only: the report afterwards says zero, and synced content is not
 * part of what it touches.
 */
import { beforeAll, describe, expect, it } from 'vitest'

import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nearby-history-')), 't.db')

/** A request carrying the paired owner's session: these routes resolve a real principal. */
function ownerRequest(url: string, init: RequestInit = {}): Request {
  return new Request(url, {
    ...init,
    headers: {
      ...ownerHeaders(),
      ...(init.headers as Record<string, string> | undefined),
    },
  })
}

type HistoryRoute = typeof import('@/server/handlers/nearby/history/route')
let H: HistoryRoute
const URL_BASE = 'http://localhost/api/nearby/history'

type StorageJson = {
  events: { count: number; oldestAt: number | null; newestAt: number | null }
  sessions: { count: number }
  listeners: number
}

/** Recent on purpose: a prune must leave rows inside the window alone. */
const NOW = Date.now()
const OLDEST = NOW - 1_000
const NEWEST = NOW - 500

beforeAll(async () => {
  H = await import('@/server/handlers/nearby/history/route')
  const { syncEventsRepo, syncSessionsRepo } = await import('@learning-hub/db')
  syncEventsRepo.appendSyncEvents([
    {
      id: 'e1',
      kind: 'remote_change',
      subjectTable: 'notes',
      subjectId: 'a',
      hlc: 1,
      at: OLDEST,
    },
    {
      id: 'e2',
      kind: 'remote_change',
      subjectTable: 'notes',
      subjectId: 'b',
      hlc: 2,
      at: NEWEST,
    },
  ])
  syncSessionsRepo.recordSyncSession({
    id: 's1',
    peerId: 'peer-a',
    transport: 'lan',
    role: 'host',
    state: 'done',
    startedAt: NOW - 2_000,
    endedAt: NOW - 1_500,
    inserted: 3,
  })
})

function post(body: unknown) {
  return H.POST(
    ownerRequest(URL_BASE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
}

describe('GET /api/nearby/history', () => {
  it('reports the footprint and the last exchanges', async () => {
    const res = await H.GET(ownerRequest(URL_BASE))
    expect(res.status).toBe(200)
    const json = (await res.json()) as {
      storage: StorageJson
      recent: { id: string; inserted: number }[]
    }
    expect(json.storage.events).toEqual({ count: 2, oldestAt: OLDEST, newestAt: NEWEST })
    expect(json.storage.sessions.count).toBe(1)
    expect(json.recent[0]).toMatchObject({ id: 's1', inserted: 3 })
    // No listener has stored a cursor here, so there is no gap to report.
    expect((json as { gaps: unknown[] }).gaps).toEqual([])
  })
})

describe('POST /api/nearby/history', () => {
  it('runs a prune on demand and answers with the new footprint', async () => {
    const res = await post({ action: 'prune' })
    expect(res.status).toBe(200)
    const json = (await res.json()) as {
      action: string
      deletedEvents: number
      storage: StorageJson
    }
    expect(json.action).toBe('prune')
    // Everything here is recent, so a prune removes nothing and says so.
    expect(json.deletedEvents).toBe(0)
    expect(json.storage.events.count).toBe(2)
  })

  it('clears the history and leaves an empty report', async () => {
    const res = await post({ action: 'clear' })
    const json = (await res.json()) as {
      deletedEvents: number
      deletedSessions: number
      storage: StorageJson
    }
    expect(json.deletedEvents).toBe(2)
    expect(json.deletedSessions).toBe(1)
    expect(json.storage.events.count).toBe(0)
    expect(json.storage.sessions.count).toBe(0)
    expect(json.storage.events.newestAt).toBeNull()
  })

  it('rejects an unknown action instead of guessing', async () => {
    const res = await post({ action: 'wipe' })
    expect(res.status).toBe(400)
  })
})
