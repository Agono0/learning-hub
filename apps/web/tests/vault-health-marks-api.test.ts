/**
 * Accepted health groups API (ENC-1229 rule 5): list them, accept one, and take it back.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-health-api-')), 'h.db')

/**
 * These requests carry a real owner session: the route resolves the caller, so a test that called
 * it anonymously was asserting the hole. The anonymous cases below assert the 401 instead.
 */
const url = (p: string) => `http://localhost${p}`

type Handler = typeof import('@/server/handlers/vault/health/marks/route')

let H: Handler
let owner: TestOwner

beforeAll(async () => {
  seatWorkspace('w1')
  H = await import('@/server/handlers/vault/health/marks/route')
  owner = await makeTestOwner()
})

const get = (qs: string) => owner.request(`/api/vault/health/marks${qs}`)
const post = (body: unknown) =>
  owner.request('/api/vault/health/marks', { method: 'POST', json: body })

const readJson = async (res: Response) =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the API returns nested marks
  (await res.json()) as Record<string, any>

describe('marks', () => {
  it('starts empty', async () => {
    const body = await readJson(await H.GET(get('?workspaceId=w1')))
    expect(body.marks).toEqual([])
  })

  it('accepts a group', async () => {
    const body = await readJson(
      await H.POST(post({ workspaceId: 'w1', groupKey: 'a|b', itemIds: ['a', 'b'] })),
    )
    expect(body).toMatchObject({ workspaceId: 'w1', groupKey: 'a|b', itemIds: ['a', 'b'] })
    const after = await readJson(await H.GET(get('?workspaceId=w1')))
    expect(after.marks).toHaveLength(1)
  })

  it('takes the acceptance back', async () => {
    const body = await readJson(
      await H.POST(post({ workspaceId: 'w1', groupKey: 'a|b', itemIds: [], forget: true })),
    )
    expect(body.removed).toBe(1)
  })

  it('refuses an anonymous caller on both verbs', async () => {
    const anonGet = await H.GET(new Request(url('/api/vault/health/marks?workspaceId=w1')))
    expect(anonGet.status).toBe(401)
    const anonPost = await H.POST(
      new Request(url('/api/vault/health/marks'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ workspaceId: 'w1', groupKey: 'a|b', itemIds: [] }),
      }),
    )
    expect(anonPost.status).toBe(401)
  })

  it('refuses a request with no workspace', async () => {
    const res = await H.GET(get('?workspaceId='))
    expect(res.status).toBeGreaterThanOrEqual(400)
  })

  it('refuses an accept with no group key', async () => {
    const res = await H.POST(post({ workspaceId: 'w1', groupKey: '', itemIds: [] }))
    expect(res.status).toBeGreaterThanOrEqual(400)
  })
})
