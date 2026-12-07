/**
 * /api/nearby/events (spec 26-local-sync LSYN-030).
 *
 * A listener reads the history-event stream one bounded page at a time and resumes from the cursor
 * it was given. A cursor that does not fit the stream is answered with a reason, never with an
 * empty page that would look like "nothing happened".
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nearby-events-')), 't.db')

import { ownerHeaders } from './helpers/principal'
import { mintRestrictedKey } from './helpers/restricted-principal'

/** A request carrying the paired owner's session: the nearby routes resolve a real principal. */
function ownerRequest(url: string, init: RequestInit = {}): Request {
  return new Request(url, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
}

type EventsRoute = typeof import('@/server/handlers/nearby/events/route')
let H: EventsRoute
const URL_BASE = 'http://localhost/api/nearby/events'

beforeAll(async () => {
  H = await import('@/server/handlers/nearby/events/route')
  const { syncEventsRepo } = await import('@learning-hub/db')
  syncEventsRepo.appendSyncEvents(
    Array.from({ length: 5 }, (_, index) => ({
      id: `evt-${index}`,
      kind: 'remote_change',
      subjectTable: 'notes',
      subjectId: `note-${index}`,
      changed: [],
      peerId: 'peer-a',
      hlc: index,
      // Recent: a GET also runs the history sweep, which trims rows older than the retention window.
      at: Date.now() - (5 - index),
    })),
  )
})

function get(query = '') {
  return H.GET(ownerRequest(`${URL_BASE}${query}`))
}

describe('GET /api/nearby/events', () => {
  it('returns one page and a cursor, and resumes exactly after it', async () => {
    const first = await get('?limit=2')
    const page = (await first.json()) as {
      events: { id: string; seq: number; subjectId: string }[]
      nextCursor: string
      hasMore: boolean
    }
    expect(page.events.map((row) => row.id)).toEqual(['evt-0', 'evt-1'])
    expect(page.hasMore).toBe(true)
    const second = await get(`?cursor=${encodeURIComponent(page.nextCursor)}&limit=10`)
    const rest = (await second.json()) as {
      events: { id: string; seq: number }[]
      hasMore: boolean
    }
    expect(rest.events.map((row) => row.id)).toEqual(['evt-2', 'evt-3', 'evt-4'])
    expect(rest.hasMore).toBe(false)
    expect(rest.events.every((row) => row.seq > page.events[1]!.seq)).toBe(true)
  })

  it('answers a cursor it cannot place instead of an empty page', async () => {
    const bad = await get('?cursor=seq:999999')
    expect(bad.status).toBe(422)
    const malformed = await get('?cursor=nonsense')
    expect(malformed.status).toBe(422)
  })

  it('refuses a limit that is not a positive number', async () => {
    const res = await get('?limit=0')
    expect(res.status).toBe(422)
  })

  it('keeps key reads available without running the retention sweep', async () => {
    const { makeTestOwner } = await import('./helpers/principal')
    const owner = await makeTestOwner()
    const key = mintRestrictedKey(owner, { scopes: ['page:read'] })
    const { resetHistoryMaintenanceClock } = await import('@/server/nearby/history-maintenance')
    resetHistoryMaintenanceClock()
    const res = await H.GET(new Request(URL_BASE, { headers: key.headers }))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { ok: boolean }).ok).toBe(true)
  })
})

describe('POST /api/nearby/events', () => {
  it('polls the held queue on its own and reports where the listener stands', async () => {
    const res = await H.POST(ownerRequest(URL_BASE, { method: 'POST' }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      ok: boolean
      released: { id: string; itemId: string; hlc: number }[]
      appliedNow: number
      stillHeld: number
      cursor: string | null
      pages: number
      gap: { reason: string } | null
    }
    expect(body.ok).toBe(true)
    expect(Array.isArray(body.released)).toBe(true)
    expect(typeof body.stillHeld).toBe('number')
    expect(body.pages).toBeGreaterThanOrEqual(1)
    // The GET calls above already moved the listener's cursor, so nothing is lost here.
    expect(body.gap).toBeNull()
    expect(body.cursor).not.toBeNull()
  })

  it('refuses a caller that is not the paired owner', async () => {
    const res = await H.POST(new Request(URL_BASE, { method: 'POST' }))
    expect(res.status).toBeGreaterThanOrEqual(400)
  })
})
