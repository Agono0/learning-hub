/**
 * The capability gate on the habits routes (#2579, #3130).
 *
 * Every handler under `src/server/handlers/habits/` asks for `habits.read` or `habits.write` through
 * `requirePrincipal(req, { capability })`. Before this, they asked for nothing at all: a key made
 * with any scope reached the owner's habits, their plans, their check-ins and their reminders,
 * because a route that names no capability is a route `requirePrincipal` answers on identity alone.
 *
 * No scope in `SCOPE_CAPABILITIES` translates to either ability, so a key can never hold them: the
 * owner's session does (`*`), and a key is refused wherever a route asks. The two principals here
 * are that key (carrying `page:write`, the widest content scope there is) and the owner's session.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-habits-gate-')), 'api.db')

/** The scopes the stub key carries, read at request time. */
const keyScopes = vi.hoisted(() => ({ current: ['page:write'] as string[] }))

vi.mock('@learning-hub/db', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db')>()
  return {
    ...real,
    principalLookup: () =>
      restrictedPrincipalLookup(real.principalLookup(), { scopes: keyScopes.current }),
  }
})

const ORIGIN = 'http://localhost:3000'
const headers = restrictedBearerHeaders(ORIGIN)

/** A bearer request. No cookie, so the session branch cannot answer for the key. */
const keyed = (path: string, method = 'GET', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

let list: typeof import('@/server/handlers/habits/route')
let checkin: typeof import('@/server/handlers/habits/checkin/route')
let reminders: typeof import('@/server/handlers/habits/reminders/route')
let sessionTime: typeof import('@/server/handlers/habits/session-time/route')
let practiceOff: typeof import('@/server/handlers/habits/practice-off/route')
let owner: Awaited<ReturnType<typeof makeTestOwner>>

beforeAll(async () => {
  await import('@learning-hub/db').then((m) => m.initDb({ path: process.env.LEARNING_HUB_DB }))
  owner = await makeTestOwner({ origin: ORIGIN })
  list = await import('@/server/handlers/habits/route')
  checkin = await import('@/server/handlers/habits/checkin/route')
  reminders = await import('@/server/handlers/habits/reminders/route')
  sessionTime = await import('@/server/handlers/habits/session-time/route')
  practiceOff = await import('@/server/handlers/habits/practice-off/route')
})

const refused = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

describe('a key holding the widest content scope', () => {
  it('cannot read the habits list', async () => {
    await refused(await list.GET(keyed('/api/habits')))
  })

  it('cannot create a habit', async () => {
    await refused(await list.POST(keyed('/api/habits', 'POST', { name: 'Walk' })))
  })

  it('cannot check a habit in', async () => {
    await refused(await checkin.POST(keyed('/api/habits/checkin', 'POST', {})))
  })

  it('cannot read the reminders', async () => {
    await refused(await reminders.GET(keyed('/api/habits/reminders')))
  })

  it('cannot read the session time', async () => {
    await refused(await sessionTime.GET(keyed('/api/habits/session-time')))
  })

  it('cannot turn practice off', async () => {
    await refused(await practiceOff.POST(keyed('/api/habits/practice-off', 'POST', {})))
  })
})

describe('a key holding an unrelated scope', () => {
  beforeAll(() => {
    keyScopes.current = ['deck:read']
  })
  afterAll(() => {
    keyScopes.current = ['page:write']
  })

  it('cannot read the habits list', async () => {
    await refused(await list.GET(keyed('/api/habits')))
  })

  it('cannot create a habit', async () => {
    await refused(await list.POST(keyed('/api/habits', 'POST', { name: 'Walk' })))
  })
})

describe('the owner, whose session holds every capability', () => {
  it('reads the habits list', async () => {
    const res = await list.GET(owner.request('/api/habits'))
    expect(res.status).not.toBe(403)
  })
})
