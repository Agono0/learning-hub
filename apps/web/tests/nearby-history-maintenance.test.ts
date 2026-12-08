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

/**
 * The hold (#6371). Sync history carries no workspace dimension, so a hold cannot be enforced inside
 * `pruneSyncHistory` - there is nothing on those rows to compare a workspace id against. The sweep
 * asks at the one place both callers share, using the workspace the session is pinned to, and
 * refuses rather than deleting while the hold is in force.
 */
describe('the sweep and a legal hold (#6371)', () => {
  const HELD = 'ws-under-hold'
  const STALE = 'held-stale-event'

  it('refuses while a hold is in force, deletes nothing, and runs once the hold has ended', async () => {
    const db = await import('@learning-hub/db')
    const raw = db.getRawDb()
    raw
      .prepare(
        `INSERT OR IGNORE INTO workspaces (id, name, slug, created_by, created_with)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(HELD, 'Held', 'held-slug', 'actor-held', '{}')
    raw
      .prepare(
        `INSERT OR REPLACE INTO workspace_legal_holds
           (id, workspace_id, authority_ref, ends_at_ms, open_ended, since_ms, set_by)
         VALUES ('hold-nearby', ?, ?, ?, ?, ?, ?)`,
      )
      .run(HELD, 'court-order-1', null, 1, NOW, 'operator')
    db.syncEventsRepo.appendSyncEvents([
      {
        id: STALE,
        kind: 'remote_change',
        subjectTable: 'notes',
        subjectId: 'note-held',
        changed: [],
        hlc: 9,
        at: NOW - 400 * DAY,
      },
    ])
    const survived = () =>
      Number((raw.prepare('SELECT COUNT(*) AS n FROM sync_events WHERE id = ?').get(STALE) as {
        n: number
      }).n)
    expect(survived()).toBe(1)

    M.resetHistoryMaintenanceClock()
    expect(M.runHistoryMaintenance({ now: NOW, force: true, workspaceId: HELD })).toEqual({
      ran: false,
      skipped: 'legal-hold',
    })
    // Refused, not postponed: the row the sweep would have deleted is still there.
    expect(survived()).toBe(1)

    // The hold ends. The refusal did not move the sweep clock, so the run that was owed happens on
    // the next poll rather than six hours after a sweep that never ran.
    raw
      .prepare(
        'UPDATE workspace_legal_holds SET open_ended = 0, ends_at_ms = ? WHERE workspace_id = ?',
      )
      .run(NOW - 1, HELD)
    const after = M.runHistoryMaintenance({ now: NOW + 1, workspaceId: HELD })
    expect(after.ran).toBe(true)
    expect(after.skipped).toBeUndefined()
    expect(survived()).toBe(0)
  })
})
