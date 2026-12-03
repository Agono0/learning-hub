/** GET /api/workspaces/usage-members against an isolated temp database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb, workspaceMembers, workspaces } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-usagem-')), 'api.db')

let owner: TestOwner
let GET: (req: Request) => Promise<Response>

beforeAll(async () => {
  owner = await makeTestOwner()
  GET = (await import('@/server/handlers/workspaces/usage-members/route')).GET
  const db = getDb()
  const now = new Date().toISOString()
  db.insert(workspaces)
    .values({
      id: 'w1',
      name: 'W',
      slug: 'w1',
      planId: 'free',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: now,
    })
    .run()
  db.insert(workspaceMembers)
    .values({
      id: owner.actorId,
      workspaceId: 'w1',
      email: 'o@x.test',
      displayName: 'O',
      role: 'owner',
      state: 'active',
      joinedAt: now,
    })
    .run()
})

describe('/api/workspaces/usage-members', () => {
  it('answers 401 without credentials', async () => {
    const res = await GET(
      new Request('http://localhost/api/workspaces/usage-members?workspaceId=w1'),
    )
    expect(res.status).toBe(401)
  })

  it('returns the view for the session member and ignores a client viewer id', async () => {
    const res = await GET(
      owner.request('/api/workspaces/usage-members?workspaceId=w1&viewerId=someone'),
    )
    expect(res.status).toBe(200)
    const json = (await res.json()) as { view: { scope: string; rows: { memberId: string }[] } }
    expect(json.view.scope).toBe('all')
    expect(json.view.rows.map((r) => r.memberId)).toEqual([owner.actorId])
  })

  it('exports CSV with a BOM and the workspace on the first line', async () => {
    const res = await GET(owner.request('/api/workspaces/usage-members?workspaceId=w1&format=csv'))
    expect(res.headers.get('content-type')).toMatch(/text\/csv/)
    // Response.text() strips a leading BOM, so check the raw bytes.
    const bytes = new Uint8Array(await res.arrayBuffer())
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    expect(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)).toContain('# workspace,w1')
  })

  it('refuses a bad timezone and a non-member workspace', async () => {
    expect(
      (await GET(owner.request('/api/workspaces/usage-members?workspaceId=w1&tz=Nope/Zone')))
        .status,
    ).toBe(400)
    expect(
      (await GET(owner.request('/api/workspaces/usage-members?workspaceId=other'))).status,
    ).toBe(400)
  })
})
