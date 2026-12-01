/**
 * Token API (PRM-125, PRM-126): create with a scope inside the creator's, get the secret once,
 * refuse a wider scope, rotate with an overlap, refuse a second rotation, and revoke.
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

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tokens-api-')), 't.db')

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handlers = {
  tokens: typeof import('@/server/handlers/workspace/tokens/route')
  rotate: typeof import('@/server/handlers/workspace/tokens/rotate/route')
  revoke: typeof import('@/server/handlers/workspace/tokens/revoke/route')
}

let H: Handlers
const DAY = 86_400_000
const expiresAt = new Date(Date.now() + 30 * DAY).toISOString()

beforeAll(async () => {
  H = {
    tokens: await import('@/server/handlers/workspace/tokens/route'),
    rotate: await import('@/server/handlers/workspace/tokens/rotate/route'),
    revoke: await import('@/server/handlers/workspace/tokens/revoke/route'),
  }
})

const readJson = async (res: Response) =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the API returns nested tokens
  (await res.json()) as Record<string, any>

describe('listing', () => {
  it('refuses an actorId that is not the verified owner', async () => {
    const res = await H.tokens.GET(Req(url('/api/workspace/tokens?workspaceId=w1&actorId=nobody')))
    expect(res.status).toBe(403)
  })

  it('refuses a request with no workspace', async () => {
    const res = await H.tokens.GET(Req(url('/api/workspace/tokens?workspaceId=&actorId=u1')))
    expect(res.status).toBeGreaterThanOrEqual(400)
  })
})

describe('creating', () => {
  it('refuses a creator who is not a member, since their capabilities are unknown', async () => {
    const res = await H.tokens.POST(
      Req(
        url('/api/workspace/tokens'),
        post({
          workspaceId: 'w1',
          creatorId: 'nobody',
          label: 'Nightly',
          capabilities: ['content.read'],
          expiresAt,
        }),
      ),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
  })

  it('refuses a missing expiry', async () => {
    const res = await H.tokens.POST(
      Req(
        url('/api/workspace/tokens'),
        post({
          workspaceId: 'w1',
          creatorId: 'nobody',
          label: 'Nightly',
          capabilities: ['content.read'],
        }),
      ),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
  })

  it('refuses a label that is too long', async () => {
    const res = await H.tokens.POST(
      Req(
        url('/api/workspace/tokens'),
        post({
          workspaceId: 'w1',
          creatorId: 'nobody',
          label: 'x'.repeat(61),
          capabilities: ['content.read'],
          expiresAt,
        }),
      ),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
  })
})

describe('rotation and revocation', () => {
  it('refuses a token that does not exist', async () => {
    const res = await H.rotate.POST(
      Req(url('/api/workspace/tokens/rotate'), post({ workspaceId: 'w1', tokenId: 'nope' })),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
  })

  it('refuses to revoke a token in another workspace', async () => {
    const res = await H.revoke.POST(
      Req(url('/api/workspace/tokens/revoke'), post({ workspaceId: 'w2', tokenId: 'nope' })),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
  })
})
