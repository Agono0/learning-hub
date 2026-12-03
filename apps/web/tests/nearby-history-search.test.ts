/**
 * /api/nearby/history/search (spec 26 LSYN-030): ask the history a question, bounded and paged.
 */
import { beforeAll, describe, expect, it } from 'vitest'

import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-history-search-api-')), 't.db')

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

type SearchRoute = typeof import('@/server/handlers/nearby/history/search/route')
let H: SearchRoute
const URL_BASE = 'http://localhost/api/nearby/history/search'

beforeAll(async () => {
  H = await import('@/server/handlers/nearby/history/search/route')
  const { syncEventsRepo } = await import('@learning-hub/db')
  syncEventsRepo.appendSyncEvents([
    {
      id: 's1',
      kind: 'remote_change',
      subjectTable: 'notes',
      subjectId: 'lease',
      hlc: 1,
      at: 1_000,
    },
    {
      id: 's2',
      kind: 'remote_change',
      subjectTable: 'cards',
      subjectId: 'card-1',
      hlc: 2,
      at: 2_000,
    },
  ])
})

function get(query: string) {
  return H.GET(ownerRequest(`${URL_BASE}${query}`))
}

describe('GET /api/nearby/history/search', () => {
  it('finds a match and reports what it scanned', async () => {
    const res = await get('?q=lease')
    expect(res.status).toBe(200)
    const json = (await res.json()) as {
      matches: { subjectId: string }[]
      scanned: number
      nextCursor: string | null
    }
    expect(json.matches).toHaveLength(1)
    expect(json.scanned).toBeGreaterThan(0)
    expect(json.nextCursor).toBeNull()
  })

  it('rejects an empty query and an unknown scope', async () => {
    expect((await get('?q=')).status).toBe(422)
    expect((await get('?q=note&scope=everything')).status).toBe(422)
  })

  it('rejects a cursor it did not write', async () => {
    expect((await get('?q=note&cursor=nope')).status).toBe(422)
  })
})
