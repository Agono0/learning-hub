/** GET/PUT /api/settings/history: owner session, retention choices, confirmation. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-hist-set-')), 'api.db')

let H: {
  route: typeof import('@/server/handlers/settings/history/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
}
let workspaceId = ''

const url = (ws = workspaceId) => `http://localhost/api/settings/history?workspaceId=${ws}`
const get = (headers: Record<string, string> = ownerHeaders()) =>
  H.route.GET(new Request(url(), { headers }))
const put = (body: unknown, headers: Record<string, string> = ownerHeaders()) =>
  H.route.PUT(
    new Request(url(), {
      method: 'PUT',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  )

beforeAll(async () => {
  H = {
    route: await import('@/server/handlers/settings/history/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
  }
  const { workspace } = await (
    await H.workspaces.POST(
      new Request('http://localhost/api/workspaces', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...ownerHeaders() },
        body: JSON.stringify({ action: 'create', name: 'History settings' }),
      }),
    )
  ).json()
  workspaceId = workspace.id
})

describe('/api/settings/history', () => {
  it('refuses a request with no session', async () => {
    expect((await get({})).status).toBe(401)
    expect((await put({ maxAgeDays: 30 }, {})).status).toBe(401)
  })

  it('reads the defaults for an owner session', async () => {
    const res = await get()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.policy).toEqual({ maxAgeDays: 90, maxVersions: 200 })
    expect(body.costs.map((c: { maxAgeDays: number | null }) => c.maxAgeDays)).toEqual([
      30,
      90,
      365,
      null,
    ])
    expect(body.lastPurge).toBeNull()
  })

  it('stores a choice and refuses values outside the list', async () => {
    expect((await put({ maxAgeDays: 365 })).status).toBe(200)
    expect((await get().then((r) => r.json())).policy.maxAgeDays).toBe(365)
    expect((await put({ maxAgeDays: 45 })).status).toBe(400)
    expect((await put({ maxAgeDays: null })).status).toBe(200)
    expect((await get().then((r) => r.json())).policy.maxAgeDays).toBeNull()
  })

  it('rejects a client supplied owner or actor field', async () => {
    expect((await put({ maxAgeDays: 30, actorId: 'someone-else' })).status).toBe(400)
  })

  it('refuses a workspace id that is not a real id', async () => {
    const res = await H.route.GET(
      new Request('http://localhost/api/settings/history?workspaceId=nope', {
        headers: ownerHeaders(),
      }),
    )
    expect(res.status).toBe(400)
  })
})
