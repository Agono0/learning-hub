/**
 * A key refused for lack of a session says `session_required`, not `capability_missing`.
 *
 * These routes act on a session, and a key has none: the guard is the credential itself. It
 * answered `capability_missing`, which is the code for "this principal does not hold that
 * capability" - a different fact, and one the app acts on (`lib/account-settings.ts` reads
 * `capability_missing` as a member's refusal). A caller reading the code learned the wrong thing
 * about why it was refused.
 *
 * Every guard runs before the route parses a query or a body, so a key reaches the refusal with no
 * parameters at all. On main each of these answers `capability_missing`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-auth-session-required-')), 'as.db')

let sessions: typeof import('../src/server/handlers/auth/sessions/route')
let revoke: typeof import('../src/server/handlers/auth/sessions/revoke/route')
let touch: typeof import('../src/server/handlers/auth/sessions/touch/route')
let revokeOthers: typeof import('../src/server/handlers/auth/sessions/revoke-others/route')
let stepUp: typeof import('../src/server/handlers/auth/step-up/route')
let region: typeof import('../src/server/handlers/auth/session-region/route')
let persistent: typeof import('../src/server/handlers/auth/sessions/persistent/route')
let owner: TestOwner
let key: RestrictedKey

beforeAll(async () => {
  owner = await makeTestOwner()
  key = mintRestrictedKey(owner)
  sessions = await import('../src/server/handlers/auth/sessions/route')
  revoke = await import('../src/server/handlers/auth/sessions/revoke/route')
  touch = await import('../src/server/handlers/auth/sessions/touch/route')
  revokeOthers = await import('../src/server/handlers/auth/sessions/revoke-others/route')
  stepUp = await import('../src/server/handlers/auth/step-up/route')
  region = await import('../src/server/handlers/auth/session-region/route')
  persistent = await import('../src/server/handlers/auth/sessions/persistent/route')
})

const get = (path: string) => new Request(`http://localhost${path}`, { headers: key.headers })
const post = (path: string) =>
  new Request(`http://localhost${path}`, {
    method: 'POST',
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: '{}',
  })

async function refused(res: Response) {
  expect(res.status).toBe(403)
  const body = (await res.json()) as { code?: string }
  expect(body.code).toBe('session_required')
  return body
}

describe('a key that has no session is told so', () => {
  it('sessions GET', async () => {
    await refused(await sessions.GET(get('/api/auth/sessions')))
  })

  it('sessions POST', async () => {
    await refused(await sessions.POST(post('/api/auth/sessions')))
  })

  it('sessions revoke', async () => {
    await refused(await revoke.POST(post('/api/auth/sessions/revoke')))
  })

  it('sessions touch', async () => {
    await refused(await touch.POST(post('/api/auth/sessions/touch')))
  })

  it('sessions revoke-others', async () => {
    await refused(await revokeOthers.POST(post('/api/auth/sessions/revoke-others')))
  })

  it('session-region GET and POST', async () => {
    await refused(await region.GET(get('/api/auth/session-region')))
    await refused(await region.POST(post('/api/auth/session-region')))
  })

  it('sessions persistent', async () => {
    await refused(await persistent.POST(post('/api/auth/sessions/persistent')))
  })

  it('step-up GET and POST', async () => {
    await refused(await stepUp.GET(get('/api/auth/step-up')))
    await refused(await stepUp.POST(post('/api/auth/step-up')))
  })
})
