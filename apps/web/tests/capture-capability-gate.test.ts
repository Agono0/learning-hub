/**
 * The capability gate on the capture automation routes, seen refusing.
 *
 * Every handler under `src/server/handlers/capture/` that declares a capability declares it with
 * `requirePrincipal(req, { capability })`. Until this file, no test in the repo could tell a
 * handler that declares one from a handler that lost it: the only principal a test could build was
 * the owner, whose session carries `*`, so both answered the same.
 *
 * The principal here is a key with `page:write`. `SCOPE_CAPABILITIES` (packages/core/src/
 * publicapi/scopes.ts) has no capture entries, so that key carries `content.read`,
 * `content.create` and `content.edit` and no capture capability at all. Each route below must
 * therefore answer 403 `capability_missing`. Remove a capability from a handler and the matching
 * test stops seeing 403, which is the point.
 *
 * The positive half - the owner's own session still getting through - lives in
 * tests/capture-reads-principal.test.ts and the per-area API suites.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-gate-')), 'api.db')

vi.mock('@learning-hub/db', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db')>()
  return {
    ...real,
    principalLookup: () => restrictedPrincipalLookup(real.principalLookup()),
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

describe('a key with no capture capability', () => {
  it('cannot run a bulk organize', async () => {
    await refused(await organizeBulk.POST(keyed('/api/capture/organize/bulk', 'POST', {})))
  })

  it('cannot read the organize tag list', async () => {
    await refused(await organizeTags.GET(keyed('/api/capture/organize/tags')))
  })

  it('cannot undo a rules run', async () => {
    await refused(await rulesUndo.POST(keyed('/api/capture/rules/undo', 'POST', {})))
  })

  it('cannot read the auto-tag patterns', async () => {
    await refused(await autoTags.GET(keyed('/api/capture/auto-tags')))
  })

  it('cannot read the unfiled review list', async () => {
    await refused(await review.GET(keyed('/api/capture/review')))
  })
})
