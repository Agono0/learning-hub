/**
 * The export and the restore are the owner's session and nothing else.
 *
 * A restore rewrites the database and a backup carries it out, so both are a person's action and not
 * a standing credential's. The route used to ask for `backup.read` and `backup.restore`, capabilities
 * no scope in `packages/core/src/publicapi/scopes.ts` maps to, so a key was refused only because
 * that mapping is absent: add one and every key carrying it could download the whole database or
 * restore over it, with no code change here and nothing to fail. The refusal is explicit now, and the
 * key below carries every scope the app knows, which is the case a mapping would have opened.
 *
 * The key is minted for real and sent as a bearer, so the refusal below is the route refusing a
 * credential the database holds, not a stub refusing itself. It used to be a stubbed
 * `principalLookup`, which #4814's move of `lib/auth.ts` onto `@learning-hub/db/repos/owner-auth`
 * silently stopped intercepting; every case then answered 401 instead of 403.
 *
 * Refs #3196 (row 4).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { allScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-backup-cap-')), 'api.db')

const ORIGIN = 'http://localhost:3000'

type Mod = typeof import('@/server/handlers/backup/route')

let route: Mod
let owner: TestOwner
let key: RestrictedKey

const keyed = (path: string, method = 'GET', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  key = mintRestrictedKey(owner, { scopes: allScopes(), label: 'backup gate' })
  route = await import('@/server/handlers/backup/route')
})

const ctx = { params: Promise.resolve({}) }

describe('a key holding every scope', () => {
  it('cannot run a restore', async () => {
    const res = await route.POST(keyed('/api/backup?mode=replace', 'POST', {}), ctx)
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'session_required' })
  })

  it('cannot download the backup', async () => {
    const res = await route.GET(keyed('/api/backup'), ctx)
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'session_required' })
  })
})

describe("the owner's session, which holds every capability", () => {
  it('downloads the backup', async () => {
    const res = await route.GET(owner.request('/api/backup'), ctx)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-disposition')).toContain('attachment')
  })

  it('reaches the restore handler, and is refused by the body rather than by the credential', async () => {
    const res = await route.POST(owner.request('/api/backup?mode=replace', { method: 'POST' }), ctx)
    expect(res.status).not.toBe(403)
  })
})
