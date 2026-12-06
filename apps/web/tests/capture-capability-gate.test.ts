/**
 * The capability gate on the capture routes, seen admitting a key that may read or arrange the
 * owner's content and refusing one that may not.
 *
 * Every handler under `src/server/handlers/capture/` that declares a capability declares it with
 * `requirePrincipal(req, { capability })`. The capture abilities ride the existing content scopes:
 * the read scope carries the rules ability and the write scope carries the organize one, so a key
 * holding the write scope reaches these routes and a key holding only an unrelated scope does not.
 *
 * Two principals, one helper: the default bearer carries `page:write`, and the second carries
 * `deck:read`, which is content-adjacent but grants no capture ability.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-gate-')), 'api.db')

/** The scopes the stub key carries, read at request time so one file can show both answers. */
const keyScopes = vi.hoisted(() => ({ current: ['page:write'] as string[] }))

// Mocked where `apps/web/src/lib/auth.ts` reads the lookup from. #4814 (5e81df2a2) moved that
// import off the `@learning-hub/db` index and onto this deep module, so a mock on the index
// intercepted nothing: the real `authenticateKey` ran, refused the test bearer as `key_refused`,
// and every keyed request answered 401 before any route code ran.
vi.mock('@learning-hub/db/repos/owner-auth', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/owner-auth')>()
  return {
    ...real,
    principalLookup: () =>
      restrictedPrincipalLookup(real.principalLookup(), { scopes: keyScopes.current }),
  }
})

const ORIGIN = 'http://localhost:3000'
const headers = restrictedBearerHeaders(ORIGIN)

/** A bearer request. No cookie, so the session branch cannot answer for the key. */
const keyed = (path: string, method = 'GET', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

let organizeBulk: typeof import('@/server/handlers/capture/organize/bulk/route')
let organizeTags: typeof import('@/server/handlers/capture/organize/tags/route')
let rulesUndo: typeof import('@/server/handlers/capture/rules/undo/route')
let autoTags: typeof import('@/server/handlers/capture/auto-tags/route')
let review: typeof import('@/server/handlers/capture/review/route')

beforeAll(async () => {
  await import('@learning-hub/db').then((m) => m.initDb({ path: process.env.LEARNING_HUB_DB }))
  // The install needs an owner before a key can speak for one: `resolvePrincipal` reads the owner
  // id and treats any other actor as a member, whose seat check would fire before the capability
  // check and the test would be about the wrong refusal.
  await makeTestOwner({ origin: ORIGIN })
  organizeBulk = await import('@/server/handlers/capture/organize/bulk/route')
  organizeTags = await import('@/server/handlers/capture/organize/tags/route')
  rulesUndo = await import('@/server/handlers/capture/rules/undo/route')
  autoTags = await import('@/server/handlers/capture/auto-tags/route')
  review = await import('@/server/handlers/capture/review/route')
})

const refused = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

describe('a key holding the write scope', () => {
  // Reading rides the read scope, which a write scope implies; arranging rides the write scope.
  // Configuring the rules that govern future captures is a configuration write and no scope grants
  // it, so those two routes refuse this key while the reading and arranging ones admit it.
  it('runs a bulk organize', async () => {
    const res = await organizeBulk.POST(keyed('/api/capture/organize/bulk', 'POST', {}))
    expect(res.status).not.toBe(403)
  })

  it('reads the organize tag list', async () => {
    const res = await organizeTags.GET(keyed('/api/capture/organize/tags'))
    expect(res.status).not.toBe(403)
  })

  it('reads the auto-tag patterns', async () => {
    const res = await autoTags.GET(keyed('/api/capture/auto-tags'))
    expect(res.status).not.toBe(403)
  })

  it('reads the unfiled review list', async () => {
    const res = await review.GET(keyed('/api/capture/review'))
    expect(res.status).not.toBe(403)
  })

  it('cannot undo a rules run, because no scope grants the rules ability', async () => {
    await refused(await rulesUndo.POST(keyed('/api/capture/rules/undo', 'POST', {})))
  })

  it('cannot add an auto-tag pattern, for the same reason', async () => {
    await refused(await autoTags.POST(keyed('/api/capture/auto-tags', 'POST', {})))
  })
})

describe('a key holding a scope with no capture ability', () => {
  const narrow = keyed
  beforeAll(() => {
    keyScopes.current = ['deck:read']
  })
  afterAll(() => {
    keyScopes.current = ['page:write']
  })

  it('cannot run a bulk organize', async () => {
    await refused(await organizeBulk.POST(narrow('/api/capture/organize/bulk', 'POST', {})))
  })

  it('cannot read the organize tag list', async () => {
    await refused(await organizeTags.GET(narrow('/api/capture/organize/tags')))
  })

  it('cannot undo a rules run', async () => {
    await refused(await rulesUndo.POST(narrow('/api/capture/rules/undo', 'POST', {})))
  })

  it('cannot read the auto-tag patterns', async () => {
    await refused(await autoTags.GET(narrow('/api/capture/auto-tags')))
  })

  it('cannot read the unfiled review list', async () => {
    await refused(await review.GET(narrow('/api/capture/review')))
  })
})

describe('a key arranging tags: rename is reversible, merge and remove are not', () => {
  const act = (action: unknown) =>
    organizeTags.POST(keyed('/api/capture/organize/tags', 'POST', { action }))

  it('admits a rename', async () => {
    const res = await act({ kind: 'rename', from: 'old', to: 'new' })
    expect(res.status).not.toBe(403)
  })

  it('refuses a merge', async () => {
    await refused(await act({ kind: 'merge', sources: ['a', 'b'], into: 'c' }))
  })

  it('refuses a remove', async () => {
    await refused(await act({ kind: 'remove', tag: 'a' }))
  })
})
