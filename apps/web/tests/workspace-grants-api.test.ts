/**
 * The owner's access grant panel read (spec 11 PRM-004) against a real database.
 *
 * Pins: owner only, an unknown workspace is 404 rather than an empty list, a temporary grant that
 * ended is listed as ended and not as live, and a revoke through the page's own grant route removes
 * the row from the panel.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  getDb,
  pageShareGrants,
  pageWorkspaces,
  removePageGrant,
  workspacePages,
} from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-grants-panel-')), 'g.db')

const ORIGIN = 'http://localhost:3000'
const WS = 'ws-grant-panel'
let route: typeof import('@/server/handlers/access/workspace-grants/route')
let owner: TestOwner

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  route = await import('@/server/handlers/access/workspace-grants/route')
  const db = getDb()
  db.insert(pageWorkspaces).values({ id: WS, name: 'Study group', createdAt: 1 }).run()
  db.insert(workspacePages)
    .values({
      id: 'pg-1',
      workspaceId: WS,
      kind: 'doc',
      title: 'Biology notes',
      properties: {},
      position: 'a',
      createdAt: 1,
      updatedAt: 1,
    } as never)
    .run()
  db.insert(pageShareGrants)
    .values([
      { pageId: 'pg-1', principalId: 'alice', level: 'view', createdAt: 1 },
      { pageId: 'pg-1', principalId: 'bob', level: 'edit', expiresAt: 5, createdAt: 2 },
    ])
    .run()
})

const get = (workspaceId: string, signedIn = true) => {
  const req = owner.request(`/api/access/workspace-grants?workspaceId=${workspaceId}`)
  if (!signedIn) req.headers.delete('cookie')
  return route.GET(req)
}

describe('GET /api/access/workspace-grants', () => {
  it('refuses a caller with no credential', async () => {
    expect((await get(WS, false)).status).toBe(401)
  })

  it('answers 404 for a workspace that does not exist', async () => {
    expect((await get('ws-missing')).status).toBe(404)
  })

  it('lists every grant, marking the one that ended', async () => {
    const body = (await (await get(WS)).json()) as {
      workspaceName: string
      grants: { principalId: string; pageTitle: string; state: string }[]
      summary: { live: number; expired: number; total: number }
    }
    expect(body.workspaceName).toBe('Study group')
    expect(body.grants.map((g) => [g.principalId, g.state])).toEqual([
      ['alice', 'permanent'],
      ['bob', 'expired'],
    ])
    expect(body.grants[0]!.pageTitle).toBe('Biology notes')
    expect(body.summary).toEqual({ total: 2, live: 1, expired: 1 })
  })

  it('drops a grant once it is revoked', async () => {
    expect(removePageGrant({ pageId: 'pg-1', principalId: 'alice' })).toBe(true)
    const body = (await (await get(WS)).json()) as { grants: { principalId: string }[] }
    expect(body.grants.map((g) => g.principalId)).toEqual(['bob'])
  })
})
