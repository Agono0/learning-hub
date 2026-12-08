/**
 * The exam-pack routes ask `study.state`, so an owner-minted key cannot fetch a pack (#5516).
 *
 * The three exam-pack routes named no capability, so `requirePrincipal` admitted any key on identity
 * alone and every owner-minted key reached them whatever its scopes - on routes that hand out a pack
 * whose `paper` carries the answer key. They now ask `study.state`, which no scope grants on purpose
 * (`SCOPE_CAPABILITIES` names none), so a key is refused however it was minted, and the detail route
 * returns the summary unless the caller asks for `?include=paper`.
 *
 * The biting cases are an owner-minted key on the list and on the `?include=paper` read; the owner's
 * own session passes the same gate on both, so the refusal is about the key and not about a route
 * that refuses everyone.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { allScopes, capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-pack-key-')), 'test.db')

const ORIGIN = 'http://localhost:3000'

let LIST: typeof import('@/server/handlers/exam-packs/route')
let ONE: typeof import('@/server/handlers/exam-packs/[id]/route')
let owner: TestOwner
let key: RestrictedKey

const ctxFor = (id: string) => ({ params: Promise.resolve({ id }) })

const asKey = (path: string) =>
  new Request(`${ORIGIN}${path}`, { method: 'GET', headers: key.headers })

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  LIST = await import('@/server/handlers/exam-packs/route')
  ONE = await import('@/server/handlers/exam-packs/[id]/route')
  key = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
})

describe('no scope grants study.state', () => {
  it('leaves it out of every scope a key can be minted with', () => {
    for (const scope of allScopes())
      expect(capabilitiesForScopes([scope])).not.toContain('study.state')
  })
})

describe('an owner-minted key cannot fetch a pack', () => {
  it('is refused the pack list with capability_missing', async () => {
    const res = await LIST.GET(asKey('/api/exam-packs'))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })

  it('is refused the pack read that carries the answer key', async () => {
    const res = await ONE.GET(asKey('/api/exam-packs/1?include=paper'), ctxFor('1'))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })
})

describe("the owner's session passes the same gate", () => {
  it('reads the pack list', async () => {
    const res = await LIST.GET(owner.request('/api/exam-packs', { method: 'GET' }))
    expect(res.status).toBe(200)
    expect(await res.json()).toHaveProperty('packs')
  })

  it('reaches the pack lookup rather than being refused, for the paper read too', async () => {
    // No pack with this id exists, so the honest answer past the gate is 404. What matters is that
    // it is not the 403 `capability_missing` the key gets one describe above.
    const res = await ONE.GET(
      owner.request('/api/exam-packs/1?include=paper', { method: 'GET' }),
      ctxFor('1'),
    )
    expect(res.status).toBe(404)
  })
})
