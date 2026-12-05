/**
 * The backup route's two halves answer to two different capabilities.
 *
 * GET names `backup.read` and POST names `backup.restore`. The repo-wide sweeps cannot see the
 * difference: an anonymous caller is refused on identity before either is consulted, and the
 * owner's session holds `*`, so a POST that stopped asking for `backup.restore` would still answer
 * the owner. This file builds a key with a real scope - `page:write`, which translates to content
 * capabilities and nothing backup-shaped; the scope catalog has no backup entry at all - and then
 * runs the same call with the owner's session.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-backup-gate-')), 'api.db')

vi.mock('@learning-hub/db', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db')>()
  return {
    ...real,
    principalLookup: () =>
      restrictedPrincipalLookup(real.principalLookup(), { scopes: ['page:write'] }),
  }
})

const ORIGIN = 'http://localhost:3000'
const HEADERS = restrictedBearerHeaders(ORIGIN)

const keyedPost = (body: unknown) =>
  new Request(new URL('/api/backup', ORIGIN), {
    method: 'POST',
    headers: { ...HEADERS, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

let backup: typeof import('@/server/handlers/backup/route')
let owner: TestOwner

beforeAll(async () => {
  await import('@learning-hub/db').then((m) => m.initDb({ path: process.env.LEARNING_HUB_DB as string }))
  owner = await makeTestOwner({ origin: ORIGIN })
  backup = await import('@/server/handlers/backup/route')
})

describe('a key whose scopes carry no backup capability', () => {
  it('cannot run a restore', async () => {
    const res = await backup.POST(keyedPost({ version: 1, tables: {} }))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })
})

describe("the owner's own session", () => {
  it('reaches the restore handler and is refused for the payload, not the capability', async () => {
    const res = await backup.POST(
      owner.request('/api/backup', { method: 'POST', json: { version: 1, tables: {} } }),
    )
    expect(res.status).not.toBe(403)
    const body = await res.json().catch(() => ({}))
    expect(body.code).not.toBe('capability_missing')
  })
})
