/**
 * Workspace region API (PRM-220, PRM-221): a workspace answers with its region, the three regions
 * with their status, and the two facts the settings row states, that the choice is fixed and that
 * there is no move path.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-region-api-')), 't.db')

type Handlers = { region: typeof import('@/server/handlers/workspace/region/route') }
let H: Handlers

beforeAll(async () => {
  H = { region: await import('@/server/handlers/workspace/region/route') }
})

describe('GET /api/workspace/region', () => {
  it('answers with the region, the three regions and no move path', async () => {
    const db = await import('@learning-hub/db')
    const ws = db.createPageWorkspace('Residency')
    const res = await H.region.GET(
      Req(`http://localhost/api/workspace/region?workspaceId=${ws.id}`),
    )
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.region).toBe('us')
    expect(body.regions.map((r: { code: string }) => r.code)).toEqual(['eu', 'us', 'mena'])
    expect(body.movePath).toBe(false)
    expect(body.labelKey).toBe('residency.region.us')
  })

  it('refuses a request with no workspace', async () => {
    const res = await H.region.GET(Req('http://localhost/api/workspace/region'))
    expect(res.status).toBeGreaterThanOrEqual(400)
  })
})
