/** L5: the owner issues a one-time secret; a second browser redeems it as the SAME owner. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pairdev-')), 'l.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let issue: typeof import('../src/server/handlers/auth/pair-device/route')
let pair: typeof import('../src/server/handlers/auth/pair/route')
const H = {
  host: 'localhost:3000',
  'sec-fetch-site': 'same-origin',
  'content-type': 'application/json',
}

beforeAll(async () => {
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  issue = await import('../src/server/handlers/auth/pair-device/route')
  pair = await import('../src/server/handlers/auth/pair/route')
})

describe('pair-device', () => {
  it('refuses anonymous callers', async () => {
    const res = await issue.POST(
      new Request('http://localhost:3000/api/auth/pair-device', { method: 'POST', headers: H }),
    )
    expect(res.status).toBe(401)
  })
  it('lets the owner issue a secret that signs a second browser in as the same owner, once', async () => {
    const res = await issue.POST(owner.request('/api/auth/pair-device', { method: 'POST' }))
    expect(res.status).toBe(201)
    const { secret } = (await res.json()) as { secret: string }
    const redeem = () =>
      pair.POST(
        new Request('http://localhost:3000/api/auth/pair', {
          method: 'POST',
          headers: H,
          body: JSON.stringify({ secret, deviceLabel: 'Phone' }),
        }),
      )
    const ok = await redeem()
    expect(ok.status).toBe(201)
    expect(((await ok.json()) as { actorId: string }).actorId).toBe(owner.actorId)
    expect(ok.headers.get('set-cookie')).toContain('lh_session=')
    expect((await redeem()).status).toBeGreaterThanOrEqual(400)
  })
})
