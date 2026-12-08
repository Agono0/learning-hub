/**
 * The seven diagnostics screens that report this install's own state refuse every key outright.
 *
 * Each of them asked for `settings.workspace`. No scope in
 * `packages/core/src/publicapi/scopes.ts` maps to that capability, so a key was refused - but with
 * `capability_missing`, the code that means "mint the key with the scope this route wants". There is
 * no such scope here and there is not meant to be one: the payload is the install's database, its
 * artifacts and its own probes, which belong to the owner's session and to nothing a key can be
 * scoped to. The refusal is `session_required`, the code the key-management routes already answer.
 *
 * The split this test pins, and the two screens it deliberately leaves alone:
 *
 *   - the seven that report instance or repository state answer a key `403 session_required`, before
 *     the read runs, so no report body comes back with it;
 *   - `outbound` states the fetch policy the app enforces and discloses nothing about the instance,
 *     and `platform-edges` reports platform rules for a device the caller describes; both keep the
 *     `settings.workspace` gate they had, which answers a key `capability_missing`.
 *
 * The owner's own session still opens the screens, which is what keeps the change from being a
 * lockout.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, ownerHeaders, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-diag-session-')), 'test.db')

const ORIGIN = 'http://localhost'

let owner: TestOwner
let writing: RestrictedKey

/** The seven that report instance or repository state, with every method each route serves. */
const SEVEN: readonly [string, 'GET' | 'POST'][] = [
  ['capacity', 'GET'],
  ['data-integrity', 'GET'],
  ['data-integrity', 'POST'],
  ['duplicates', 'GET'],
  ['note-card-links', 'GET'],
  ['note-card-links', 'POST'],
  ['platform-server', 'GET'],
  ['spec-honesty', 'GET'],
  ['verify', 'GET'],
]

const call = async (path: string, method: 'GET' | 'POST', headers: Record<string, string>) => {
  const route = (await import(`@/server/handlers/diagnostics/${path}/route`)) as Record<
    string,
    (req: Request) => Promise<Response>
  >
  const handler = route[method]
  if (!handler) throw new Error(`${path} serves no ${method}`)
  return handler(
    new Request(new URL(`/api/diagnostics/${path}`, ORIGIN), {
      method,
      headers: { ...headers, 'content-type': 'application/json' },
      body: method === 'POST' ? '{}' : undefined,
    }),
  )
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  // `page:write` is the ordinary key a page-scoped surface would hold; it carries content.read and
  // content.create, so it is a credential the app issues rather than a stub.
  writing = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
})

describe('a key on the screens that report instance or repository state', () => {
  it.each(SEVEN)('%s %s answers session_required, not a capability', async (path, method) => {
    const res = await call(path, method, writing.headers)
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string; detail?: { code?: string } }
    expect(body.code ?? body.detail?.code).toBe('session_required')
    // The refusal is the whole body: nothing the screen would have reported came back with it.
    expect('report' in body).toBe(false)
    expect('ok' in body).toBe(false)
  })
})

describe('the two screens this leaves as they are', () => {
  it('outbound keeps its capability gate, which a key cannot satisfy', async () => {
    const res = await call('outbound', 'GET', writing.headers)
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string; detail?: { code?: string } }
    expect(body.code ?? body.detail?.code).toBe('capability_missing')
  })

  it('platform-edges keeps its capability gate, which a key cannot satisfy', async () => {
    const res = await call('platform-edges', 'GET', writing.headers)
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string; detail?: { code?: string } }
    expect(body.code ?? body.detail?.code).toBe('capability_missing')
  })
})

describe('a signed-in owner', () => {
  it('still reads the capacity console', async () => {
    const res = await call('capacity', 'GET', ownerHeaders(ORIGIN))
    expect(res.status).toBe(200)
  })

  it('still reads the duplicates scan', async () => {
    const res = await call('duplicates', 'GET', ownerHeaders(ORIGIN))
    expect(res.status).toBe(200)
  })
})
