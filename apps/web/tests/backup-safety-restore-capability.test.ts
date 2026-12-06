/**
 * `/api/backup/safety` asks for the two backup capabilities, and no scope grants either.
 *
 * #4714 covers `/api/backup` itself. This sibling is the undo path: GET lists the pre-restore
 * copies, POST puts one back with a Full Replace, and it had no test at all. A restore is the most
 * destructive single action in the app, so the refusal has to be proven rather than assumed from
 * the route's own line: no scope in `packages/core/src/publicapi/scopes.ts` maps to
 * `backup.restore` or `backup.read`, so every key is refused whatever it carries.
 *
 * The owner's side is asserted too, so the file cannot pass by refusing everyone: the owner reaches
 * the handler and is refused by the body (400 for an unknown safety copy), not by the credential.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-backup-safety-')), 'test.db')

// The specifier is the deep module, not the package index: `apps/web/src/lib/auth.ts` imports
// `principalLookup` from `@learning-hub/db/repos/owner-auth` since 5e81df2a2, so a mock of the index
// intercepts nothing and the real lookup answers 401 `unknown_key` for the test bearer (#4821).
vi.mock('@learning-hub/db/repos/owner-auth', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/owner-auth')>()
  return {
    ...real,
    principalLookup: () =>
      restrictedPrincipalLookup(real.principalLookup(), { scopes: ['page:write'] }),
  }
})

const ORIGIN = 'http://localhost'

let owner: TestOwner
let safetyRoute: typeof import('@/server/handlers/backup/safety/route')

const asKey = (path: string, method: string, body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...restrictedBearerHeaders(ORIGIN), 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  safetyRoute = await import('@/server/handlers/backup/safety/route')
})

const refusal = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

describe('a key is refused the pre-restore copies', () => {
  it('cannot put a safety copy back without backup.restore', async () => {
    await refusal(
      await safetyRoute.POST(
        asKey('/api/backup/safety', 'POST', {
          id: 'safety-2026-12-01T00-00-00-000Z',
          confirm: 'UNDO',
        }),
      ),
    )
  })

  it('cannot list the safety copies without backup.read', async () => {
    await refusal(await safetyRoute.GET(asKey('/api/backup/safety', 'GET')))
  })
})

describe('the owner reaches the same handler', () => {
  it('is refused by the body, not by the credential, for an unknown safety copy', async () => {
    const res = await safetyRoute.POST(
      owner.request('/api/backup/safety', {
        method: 'POST',
        json: { id: 'safety-2026-12-01T00-00-00-000Z', confirm: 'UNDO' },
      }),
    )
    expect(res.status).toBe(400)
  })

  it('may list them', async () => {
    const res = await safetyRoute.GET(owner.request('/api/backup/safety'))
    expect(res.status).toBe(200)
  })
})
