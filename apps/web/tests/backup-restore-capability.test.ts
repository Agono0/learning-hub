/**
 * The backup route asks for `backup.restore` on the write and `backup.read` on the read.
 *
 * No scope in `packages/core/src/publicapi/scopes.ts` maps to either capability: a restore rewrites
 * the database and a backup carries it out, so both are a person's action, not a standing
 * credential's. The only test that mounted this handler asserted the anonymous 401 and that the
 * owner is not refused (`tests/guard-tier1-principal.test.ts`), which cannot tell a route that asks
 * for `backup.restore` from one that lost the line.
 *
 * Refs #3196 (row 4).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-backup-cap-')), 'api.db')

// The lookup is mocked where `apps/web/src/lib/auth.ts` imports it from. #4814 (5e81df2a2) moved
// that import off the `@learning-hub/db` index and onto this deep module, so a mock on the index no
// longer reaches the resolver: the real key authentication ran and refused the test bearer as
// `key_refused`, which is why both keyed cases answered 401 instead of 403 on main.
vi.mock('@learning-hub/db/repos/owner-auth', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/owner-auth')>()
  return { ...real, principalLookup: () => restrictedPrincipalLookup(real.principalLookup()) }
})

const ORIGIN = 'http://localhost:3000'

type Mod = typeof import('@/server/handlers/backup/route')

let route: Mod
let owner: TestOwner

const keyed = (path: string, method = 'GET', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...restrictedBearerHeaders(ORIGIN), 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  route = await import('@/server/handlers/backup/route')
})

const ctx = { params: Promise.resolve({}) }

describe('a key, which no scope gives a backup capability', () => {
  it('cannot run a restore', async () => {
    const res = await route.POST(keyed('/api/backup?mode=replace', 'POST', {}), ctx)
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })

  it('cannot download the backup', async () => {
    const res = await route.GET(keyed('/api/backup'), ctx)
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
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
