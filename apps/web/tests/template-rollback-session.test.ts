/**
 * A template rollback is the owner's session and nothing else.
 *
 * Restoring a snapshot over an install rewrites the install, pins its version and marks an update
 * undone, with nobody present to answer for it. `content.edit` let a `page:write` key through, so a
 * key could undo an update the owner had accepted. The route asks `requireSessionOnly` now: a key
 * answers 403 `session_required` before the install is even looked up, and the owner's session
 * reaches the lookup.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-template-rollback-')), 'tr.db')

let route: typeof import('../src/server/handlers/templates/installs/[id]/rollback/route')
let owner: TestOwner
let key: RestrictedKey

beforeAll(async () => {
  owner = makeTestOwner()
  key = mintRestrictedKey(owner)
  route = await import('../src/server/handlers/templates/installs/[id]/rollback/route')
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const post = (headers: Record<string, string>) =>
  new Request('http://localhost/api/templates/installs/inst-1/rollback', {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: '{}',
  })

describe('POST /api/templates/installs/[id]/rollback', () => {
  it('refuses a key that holds content.edit', async () => {
    const res = await route.POST(post(key.headers), ctx('inst-1'))
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('session_required')
  })

  it('lets the owner session reach the install lookup', async () => {
    const res = await route.POST(owner.request('/api/templates/installs/inst-1/rollback', { method: 'POST', json: {} }), ctx('inst-1'))
    // Not 403: the gate is the credential. The install does not exist in this fresh database.
    expect(res.status).toBe(404)
  })
})
