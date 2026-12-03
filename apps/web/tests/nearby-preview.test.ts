/**
 * /api/nearby/preview (spec 26 LSYN-006): what a sync would send, and what one merge would change.
 */
import { beforeAll, describe, expect, it } from 'vitest'

import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nearby-preview-')), 't.db')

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

type PreviewRoute = typeof import('@/server/handlers/nearby/preview/route')
let H: PreviewRoute
const URL_BASE = 'http://localhost/api/nearby/preview'

beforeAll(async () => {
  H = await import('@/server/handlers/nearby/preview/route')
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

describe('GET /api/nearby/preview', () => {
  it('summarizes what this device would send', async () => {
    const res = await H.GET(ownerRequest(URL_BASE))
    expect(res.status).toBe(200)
    const json = (await res.json()) as {
      local: { tables: { table: string; rows: number }[]; totals: { tables: number; rows: number } }
    }
    expect(Array.isArray(json.local.tables)).toBe(true)
    expect(json.local.totals.tables).toBe(json.local.tables.length)
    expect(json.local.totals.rows).toBeGreaterThanOrEqual(0)
  })
})

describe('POST /api/nearby/preview', () => {
  it('predicts inserts and updates against an incoming change set', async () => {
    const res = await post({
      incoming: {
        tables: {
          notes: [
            { id: 'preview-new', title: 'from the peer', updated_at: '2026-12-02T00:00:00.000Z' },
          ],
        },
      },
    })
    expect(res.status).toBe(200)
    const json = (await res.json()) as {
      preview: { totals: { inserts: number }; needsAttention: boolean }
    }
    expect(json.preview.totals.inserts).toBe(1)
    expect(json.preview.needsAttention).toBe(false)
  })

  it('rejects a body with no incoming change set', async () => {
    expect((await post({})).status).toBe(400)
  })
})
