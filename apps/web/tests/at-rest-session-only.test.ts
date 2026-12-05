/**
 * At-rest conversion is admin-class: a key may not start, drive or stop it.
 *
 * A conversion re-encrypts every table in the workspace. The scope catalog already refuses to hand
 * a key the admin-class resources at all, on the reasoning that a credential that can be stolen and
 * replayed must not be able to widen its own authority; a conversion belongs to that class, and the
 * key-management routes answer a key the same way. This file proves the refusal and then proves the
 * owner's own session still gets through, so the gate is the credential and not the route.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-at-rest-')), 'api.db')

vi.mock('@learning-hub/db', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db')>()
  return { ...real, principalLookup: () => restrictedPrincipalLookup(real.principalLookup()) }
})

const ORIGIN = 'http://localhost:3000'
const HEADERS = restrictedBearerHeaders(ORIGIN)

const keyed = (body: unknown) =>
  new Request(new URL('/api/settings/at-rest', ORIGIN), {
    method: 'POST',
    headers: { ...HEADERS, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const params = {
  v: 1 as const,
  kdf: 'PBKDF2-SHA256' as const,
  iterations: 310_000,
  salt: 'c2FsdA==',
  checkIv: 'aXY=',
  check: 'Y2hlY2s=',
}

let route: typeof import('@/server/handlers/settings/at-rest/route')
let owner: TestOwner

beforeAll(async () => {
  await import('@learning-hub/db').then((m) => m.initDb({ path: process.env.LEARNING_HUB_DB as string }))
  owner = await makeTestOwner({ origin: ORIGIN })
  route = await import('@/server/handlers/settings/at-rest/route')
})

describe('a key', () => {
  it('cannot start a conversion', async () => {
    const res = await route.POST(keyed({ action: 'enable', params }))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'session_required' })
  })

  it('cannot drive one either', async () => {
    const res = await route.POST(keyed({ action: 'convert' }))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'session_required' })
  })
})

describe("the owner's own session", () => {
  it('is refused for the state, not the credential, and can start a conversion once', async () => {
    const early = await route.POST(
      owner.request('/api/settings/at-rest', { method: 'POST', json: { action: 'convert' } }),
    )
    expect(early.status).toBe(409)
    expect(await early.json()).toMatchObject({ code: 'bad_transition' })

    const started = await route.POST(
      owner.request('/api/settings/at-rest', { method: 'POST', json: { action: 'enable', params } }),
    )
    expect(started.status).toBe(200)

    const again = await route.POST(
      owner.request('/api/settings/at-rest', { method: 'POST', json: { action: 'enable', params } }),
    )
    // While a conversion is running the mode is still `off`, so the second enable is caught by the
    // job state machine rather than by the mode guard: either refusal is honest, and the test says so.
    expect(again.status).toBe(409)
    const body = await again.json()
    expect(['already_on', 'bad_transition']).toContain(body.code)
  })
})
