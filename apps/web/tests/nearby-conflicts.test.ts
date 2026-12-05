/**
 * Conflict records (spec 26 LSYN-033): what a merge surfaced survives the session, and settling one
 * is a decision the record keeps.
 */
import { beforeAll, describe, expect, it } from 'vitest'

import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nearby-conflicts-')), 't.db')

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

type ConflictsRoute = typeof import('@/server/handlers/nearby/conflicts/route')
type Records = typeof import('@/server/nearby/conflict-records')
let H: ConflictsRoute
let R: Records

const URL_BASE = 'http://localhost/api/nearby/conflicts'
const AT = 1_800_000_000_000

beforeAll(async () => {
  H = await import('@/server/handlers/nearby/conflicts/route')
  R = await import('@/server/nearby/conflict-records')
})

describe('recordSessionConflicts', () => {
  it('records one row per disagreed column and nothing for an empty list', () => {
    expect(
      R.recordSessionConflicts({ conflicts: [], sessionId: 's0', peerId: 'p', at: AT }),
    ).toEqual({ recorded: 0, error: null })
    const result = R.recordSessionConflicts({
      conflicts: [
        {
          table: 'notes',
          winner: 'incoming',
          columns: ['title', 'body'],
          incomingAt: '2026-12-02T00:00:02.000Z',
          localAt: '2026-12-02T00:00:01.000Z',
        },
      ],
      sessionId: 's1',
      peerId: 'peer-a',
      at: AT,
    })
    expect(result).toEqual({ recorded: 2, error: null })
  })

  it('is idempotent for the same session and field', () => {
    const again = R.recordSessionConflicts({
      conflicts: [
        {
          table: 'notes',
          winner: 'incoming',
          columns: ['title'],
          incomingAt: '2026-12-02T00:00:02.000Z',
          localAt: '2026-12-02T00:00:01.000Z',
        },
      ],
      sessionId: 's1',
      peerId: 'peer-a',
      at: AT,
    })
    expect(again.recorded).toBe(0)
  })
})

describe('/api/nearby/conflicts', () => {
  it('lists unresolved conflicts with a summary', async () => {
    const res = await H.GET(ownerRequest(URL_BASE))
    const json = (await res.json()) as {
      conflicts: { id: string; field: string; winner: string }[]
      summary: { unresolved: number; byPeer: { peerId: string; unresolved: number }[] }
    }
    expect(json.summary.unresolved).toBe(2)
    expect(json.summary.byPeer[0]).toEqual({ peerId: 'peer-a', unresolved: 2 })
    expect(json.conflicts.map((row) => row.field).sort()).toEqual(['body', 'title'])
  })

  it('settles one and keeps the first answer when asked again', async () => {
    const list = (await (await H.GET(ownerRequest(URL_BASE))).json()) as {
      conflicts: { id: string }[]
    }
    const id = list.conflicts[0].id
    const post = (resolution: string) =>
      H.POST(
        ownerRequest(URL_BASE, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id, resolution }),
        }),
      )

    const first = (await (await post('keep_local')).json()) as {
      conflict: { resolution: string; resolvedAt: number | null }
      summary: { unresolved: number }
    }
    expect(first.conflict.resolution).toBe('keep_local')
    expect(first.conflict.resolvedAt).not.toBeNull()
    expect(first.summary.unresolved).toBe(1)

    const second = (await (await post('keep_remote')).json()) as {
      conflict: { resolution: string }
    }
    expect(second.conflict.resolution).toBe('keep_local')
  })

  it('rejects an unknown resolution and an unknown id', async () => {
    const bad = await H.POST(
      ownerRequest(URL_BASE, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: 'x', resolution: 'keep_everything' }),
      }),
    )
    expect(bad.status).toBe(400)
    const missing = await H.POST(
      ownerRequest(URL_BASE, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: 'nope', resolution: 'keep_local' }),
      }),
    )
    expect(missing.status).toBe(404)
  })
})
