/** L5 route conversion: workspaces/ refuses anonymous and forged-actor calls. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-conv-')), 'l.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let workspaces: typeof import('../src/server/handlers/workspaces/route')

beforeAll(async () => {
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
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
