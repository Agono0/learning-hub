/** L5 route conversion: workspaces/ and workspace/tokens refuse anonymous and forged-actor calls. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-conv-')), 'l.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let tokens: typeof import('../src/server/handlers/workspace/tokens/route')
let workspaces: typeof import('../src/server/handlers/workspaces/route')

beforeAll(async () => {
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  tokens = await import('../src/server/handlers/workspace/tokens/route')
  workspaces = await import('../src/server/handlers/workspaces/route')
})

describe('workspaces/', () => {
  it('401 without a session', async () => {
    const res = await workspaces.GET(
      new Request('http://localhost:3000/api/workspaces', { headers: { host: 'localhost:3000' } }),
    )
    expect(res.status).toBe(401)
  })
  it('lists for the owner', async () => {
    expect((await workspaces.GET(owner.request('/api/workspaces'))).status).toBe(200)
  })
  it('create-tenant with a forged creatorId is 403', async () => {
    const res = await workspaces.POST(
      owner.request('/api/workspaces', {
        method: 'POST',
        json: {
          action: 'create-tenant',
          name: 'X',
          creatorId: 'someone-else',
          creatorEmail: 'a@b.co',
        },
      }),
    )
    expect(res.status).toBe(403)
  })
})

describe('workspace/tokens', () => {
  it('401 without a session', async () => {
    const res = await tokens.GET(
      new Request('http://localhost:3000/api/workspace/tokens?workspaceId=w&actorId=a', {
        headers: { host: 'localhost:3000' },
      }),
    )
    expect(res.status).toBe(401)
  })
  it('a forged actorId is 403', async () => {
    const res = await tokens.GET(
      owner.request('/api/workspace/tokens?workspaceId=w&actorId=mallory'),
    )
    expect(res.status).toBe(403)
  })
  it('the owner own actorId passes the identity check', async () => {
    const res = await tokens.GET(
      owner.request(`/api/workspace/tokens?workspaceId=w&actorId=${owner.actorId}`),
    )
    expect(res.status).toBe(200)
  })
})
