/**
 * Workspace creation with a region (PRM-221): the picker's choice reaches the row, the default
 * applies when nobody chose, and a region that is not one of the three is refused rather than
 * swapped for the default.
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

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-region-create-')), 't.db')

type Handlers = {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  region: typeof import('@/server/handlers/workspace/region/route')
}
let H: Handlers

const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    region: await import('@/server/handlers/workspace/region/route'),
  }
})

describe('POST /api/workspaces with a region', () => {
  it('stores the picked region and reads it back', async () => {
    const res = await H.workspaces.POST(
      Req(
        'http://localhost/api/workspaces',
        post({ action: 'create', name: 'EU space', region: 'eu' }),
      ),
    )
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.workspace.region).toBe('eu')
    const read = await H.region.GET(
      Req(`http://localhost/api/workspace/region?workspaceId=${body.workspace.id}`),
    )
    expect((await read.json()).region).toBe('eu')
  })

  it('takes the default when nobody chose', async () => {
    const res = await H.workspaces.POST(
      Req('http://localhost/api/workspaces', post({ action: 'create', name: 'Default space' })),
    )
    expect((await res.json()).workspace.region).toBe('us')
  })

  it('refuses a region that is not one of the three', async () => {
    const res = await H.workspaces.POST(
      Req(
        'http://localhost/api/workspaces',
        post({ action: 'create', name: 'Odd space', region: 'asia' }),
      ),
    )
    expect(res.status).toBe(400)
    expect((await res.json()).error).toBe('region_unavailable')
  })
})
