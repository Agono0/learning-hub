/**
 * A key that does not hold `content.read` is refused on a nested route the family sweeps missed.
 *
 * The family sweeps globbed one level under `handlers/`, so routes like `themes/collections` and
 * `raids/[id]/join` were never matched and kept answering any key in the owner's name. This case
 * proves one of them against the real handler with a real key, so the gate cannot be a row in the
 * generated policy that nobody answers.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nested-key-')), 'test.db')

const ORIGIN = 'http://localhost'

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let key: RestrictedKey
let workspaceId: string

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Nested route key refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  // usage:read grants billing.view only, so this key holds no content.read.
  key = mintRestrictedKey(owner, { scopes: ['usage:read'], workspaceId, origin: ORIGIN, label: 'nested' })
})

const asKey = (path: string, method = 'GET', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const refusal = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

describe('a key without content.read', () => {
  it('cannot list theme collections', async () => {
    const route = await import('@/server/handlers/themes/collections/route')
    await refusal(await route.GET(asKey(`/api/themes/collections?workspaceId=${workspaceId}`)))
  })

  it('cannot join a raid', async () => {
    const route = await import('@/server/handlers/raids/[id]/join/route')
    await refusal(
      await route.POST(asKey('/api/raids/raid-1/join', 'POST', { workspaceId }), { params: { id: 'raid-1' } }),
    )
  })
})
