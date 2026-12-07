/**
 * A key that does not hold `content.read` is refused on /api/task-templates.
 *
 * The task-templates routes settled identity and nothing else, so a key minted for any other surface
 * reached them in the owner's name. The route now asks the principal for `content.read`, whose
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

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-task-templates-key-capability-')), 'test.db')

const ORIGIN = 'http://localhost'

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let key: RestrictedKey
let workspaceId: string

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Task template key refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  // usage:read grants billing.view only, so this key holds no content.read.
  key = mintRestrictedKey(owner, { scopes: ['usage:read'], workspaceId, origin: ORIGIN, label: 'task-templates-key-capability' })
})

describe('a key without content.read', () => {
  it('is refused on GET /api/task-templates', async () => {
    const route = await import('@/server/handlers/task-templates/route.ts')
    const res = await route.GET(
      new Request(new URL(`/api/task-templates?workspaceId=${workspaceId}`, ORIGIN), {
        method: 'GET',
        headers: { ...key.headers },
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })
})
