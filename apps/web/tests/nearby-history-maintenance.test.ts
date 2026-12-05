/**
 * The history sweep and the poll it rides on (spec 26 LSYN-030, folder 41 storage pressure).
 *
 * Two things to hold: the sweep trims the stream and says what it removed, and it runs at most once
 * per interval, so a listener polling every few seconds does not delete every few seconds. The
 * events route reports the sweep on the poll that ran it and stays quiet on the ones that did not.
 */
import { beforeAll, describe, expect, it } from 'vitest'

import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nearby-maint-')), 't.db')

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

type MaintModule = typeof import('@/server/nearby/history-maintenance')
type EventsRoute = typeof import('@/server/handlers/nearby/events/route')

let M: MaintModule
let H: EventsRoute

const DAY = 24 * 60 * 60 * 1000
const NOW = 1_800_000_000_000

beforeAll(async () => {
  M = await import('@/server/nearby/history-maintenance')
  H = await import('@/server/handlers/nearby/events/route')
  const { syncEventsRepo } = await import('@learning-hub/db')
  syncEventsRepo.appendSyncEvents([
    {
      id: 'stale-event',
      kind: 'remote_change',
      subjectTable: 'notes',
      subjectId: 'note-old',
      changed: [],
      hlc: 1,
      at: NOW - 400 * DAY,
    },
    {
      id: 'fresh-event',
      kind: 'remote_change',
      subjectTable: 'notes',
      subjectId: 'note-new',
      changed: [],
      hlc: 2,
      at: NOW - DAY,
    },
  ])
})

describe('runHistoryMaintenance', () => {
  it('runs a sweep when forced and reports what it removed', () => {
    const result = M.runHistoryMaintenance({ now: NOW, force: true })
    expect(result.ran).toBe(true)
    expect(result.error).toBeUndefined()
    expect(result.deletedEvents).toBe(1)
    expect(result.keptEvents).toBe(1)
    expect(result.deletedSessions).toBe(0)
  })

  it('does not sweep again inside the interval', () => {
    M.resetHistoryMaintenanceClock()
    const first = M.runHistoryMaintenance({ now: NOW, force: true })
    expect(first.ran).toBe(true)
    const second = M.runHistoryMaintenance({ now: NOW + 60_000 })
    expect(second).toEqual({ ran: false })
    const afterInterval = M.runHistoryMaintenance({
      now: NOW + M.HISTORY_SWEEP_INTERVAL_MS + 1,
    })
    expect(afterInterval.ran).toBe(true)
  })
})

describe('GET /api/nearby/events', () => {
  it('carries the sweep on the poll that ran it, and not on the next one', async () => {
    M.resetHistoryMaintenanceClock()
    const first = await H.GET(ownerRequest('http://localhost/api/nearby/events?limit=1'))
    const firstBody = (await first.json()) as { ok: boolean; maintenance?: { ran: boolean } }
    expect(first.status).toBe(200)
    expect(firstBody.ok).toBe(true)
    expect(firstBody.maintenance?.ran).toBe(true)

    const second = await H.GET(ownerRequest('http://localhost/api/nearby/events?limit=1'))
    const secondBody = (await second.json()) as { ok: boolean; maintenance?: unknown }
    expect(secondBody.ok).toBe(true)
    expect(secondBody.maintenance).toBeUndefined()
  })
})
