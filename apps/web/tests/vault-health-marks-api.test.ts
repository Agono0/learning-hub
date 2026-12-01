/**
 * Accepted health groups API (ENC-1229 rule 5): list them, accept one, and take it back.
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

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-health-api-')), 'h.db')

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handler = typeof import('@/server/handlers/vault/health/marks/route')

let H: Handler

beforeAll(async () => {
  H = await import('@/server/handlers/vault/health/marks/route')
})

const readJson = async (res: Response) =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the API returns nested marks
  (await res.json()) as Record<string, any>

describe('marks', () => {
  it('starts empty', async () => {
    const body = await readJson(await H.GET(Req(url('/api/vault/health/marks?workspaceId=w1'))))
    expect(body.marks).toEqual([])
  })

  it('accepts a group', async () => {
    const body = await readJson(
      await H.POST(
        Req(
          url('/api/vault/health/marks'),
          post({ workspaceId: 'w1', groupKey: 'a|b', itemIds: ['a', 'b'] }),
        ),
      ),
    )
    expect(body).toMatchObject({ workspaceId: 'w1', groupKey: 'a|b', itemIds: ['a', 'b'] })
    const after = await readJson(await H.GET(Req(url('/api/vault/health/marks?workspaceId=w1'))))
    expect(after.marks).toHaveLength(1)
  })

  it('takes the acceptance back', async () => {
    const body = await readJson(
      await H.POST(
        Req(
          url('/api/vault/health/marks'),
          post({ workspaceId: 'w1', groupKey: 'a|b', itemIds: [], forget: true }),
        ),
      ),
    )
    expect(body.removed).toBe(1)
  })

  it('refuses a request with no workspace', async () => {
    const res = await H.GET(Req(url('/api/vault/health/marks?workspaceId=')))
    expect(res.status).toBeGreaterThanOrEqual(400)
  })

  it('refuses an accept with no group key', async () => {
    const res = await H.POST(
      Req(url('/api/vault/health/marks'), post({ workspaceId: 'w1', groupKey: '', itemIds: [] })),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
  })
})
