/**
 * A key that does not hold `automation.read` is refused on /api/automations.
 *
 * The automations routes settled identity and nothing else, so a key minted for any other surface
 * reached them in the owner's name. The route now asks the principal for `automation.read`, whose
 * capabilities are the key's scopes intersected with the owner's. This case proves the refusal
 * with a real key and the real handler - a capability line that is only a row in the generated
 * policy would leave this suite green.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-automations-key-capability-')), 'test.db')

const ORIGIN = 'http://localhost'

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let key: RestrictedKey
let workspaceId: string

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Automation key refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  // page:read grants content.read only, so this key holds no automation.read.
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId, origin: ORIGIN, label: 'automations-key-capability' })
})

describe('a key without automation.read', () => {
  it('is refused on GET /api/automations', async () => {
    const route = await import('@/server/handlers/automations/route.ts')
    const res = await route.GET(
      new Request(new URL(`/api/automations?workspaceId=${workspaceId}`, ORIGIN), {
        method: 'GET',
        headers: { ...key.headers },
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })
})
