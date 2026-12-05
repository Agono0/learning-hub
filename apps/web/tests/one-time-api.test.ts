/**
 * One time secrets over HTTP (spec 27.55 and 27.99): the creator needs a principal, the reader needs
 * no account, the count moves in the same request that returns the content, and a revoke makes the
 * link useless.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-onetime-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let CREATE: typeof import('@/server/handlers/one-time/route')
let ONE: typeof import('@/server/handlers/one-time/[id]/route')
let OPEN: typeof import('@/server/handlers/one-time/[id]/open/route')
let owner: TestOwner

async function create(json: Record<string, unknown> = {}): Promise<string> {
  const res = await CREATE.POST(
    owner.request('/api/one-time', {
      method: 'POST',
      json: { ciphertext: 'ct-blob', ...json },
    }),
  )
  expect(res.status).toBe(200)
  const body = (await res.json()) as { secret: { id: string; expiresAt: string } }
  return body.secret.id
}

function open(id: string): Promise<Response> {
  return OPEN.POST(new Request(`${ORIGIN}/api/one-time/${id}/open`, { method: 'POST' }))
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  CREATE = await import('@/server/handlers/one-time/route')
  ONE = await import('@/server/handlers/one-time/[id]/route')
  OPEN = await import('@/server/handlers/one-time/[id]/open/route')
})

describe('creating a secret', () => {
  it('needs a principal', async () => {
    const res = await CREATE.POST(
      new Request(`${ORIGIN}/api/one-time`, {
        method: 'POST',
        headers: { host: new URL(ORIGIN).host, 'content-type': 'application/json' },
        body: JSON.stringify({ ciphertext: 'ct' }),
      }),
    )
    expect(res.status).toBe(401)
  })

  it('answers with the header and never the key', async () => {
    const res = await CREATE.POST(
      owner.request('/api/one-time', {
        method: 'POST',
        json: { ciphertext: 'ct-blob', readLimit: 3, expiry: 'one_hour' },
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>
    expect(JSON.stringify(body)).not.toContain('WRAPPED')
    const secret = body.secret as { id: string; readLimit: unknown; expiresAt: string }
    expect(secret.id.startsWith('ots_')).toBe(true)
    expect(secret.readLimit).toBe(3)
  })
})

describe('opening a secret', () => {
  it('gives the content once and refuses the second read without a principal', async () => {
    const id = await create()
    const first = await open(id)
    expect(first.status).toBe(200)
    const body = (await first.json()) as { ciphertext: string; readCount: number }
    expect(body.ciphertext).toBe('ct-blob')
    expect(body.readCount).toBe(1)
    const second = await open(id)
    expect(second.status).toBe(409)
    expect(((await second.json()) as { error: { code?: string } }).error).toBeTruthy()
  })

  it('answers not found for an unknown id and refuses a malformed one', async () => {
    expect((await open('ots_doesnotexist')).status).toBe(404)
    const bad = await OPEN.POST(new Request(`${ORIGIN}/api/one-time/nope/open`, { method: 'POST' }))
    expect(bad.status).toBe(400)
  })
})

describe('the creator view', () => {
  it('shows the state and the count and no reader identity', async () => {
    const id = await create()
    await open(id)
    const res = await ONE.GET(owner.request(`/api/one-time/${id}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { status: Record<string, unknown> }
    expect(body.status.state).toBe('used')
    expect(body.status.count).toBe(1)
    expect(Object.keys(body.status).sort()).toEqual(['count', 'expiresAt', 'readAt', 'state'])
  })

  it('needs a principal and answers not found for an id that is not the owner’s', async () => {
    const id = await create()
    expect((await ONE.GET(new Request(`${ORIGIN}/api/one-time/${id}`))).status).toBe(401)
    // Owner isolation itself is proved in the repository suite; here the route must not leak a row
    // that the owner filter does not return.
    const res = await ONE.GET(owner.request('/api/one-time/ots_notmine'))
    expect(res.status).toBe(404)
  })
})

describe('revoking a secret', () => {
  it('makes the link useless', async () => {
    const id = await create()
    const res = await ONE.DELETE(owner.request(`/api/one-time/${id}`, { method: 'DELETE' }))
    expect(res.status).toBe(200)
    expect((await open(id)).status).toBe(409)
  })

  it('needs a principal', async () => {
    const id = await create()
    const res = await ONE.DELETE(new Request(`${ORIGIN}/api/one-time/${id}`, { method: 'DELETE' }))
    expect(res.status).toBe(401)
  })
})
