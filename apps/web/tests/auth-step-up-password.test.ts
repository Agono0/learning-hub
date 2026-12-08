/**
 * The step-up password (#8506, #3127): a proof is written only after the password matches.
 *
 * What this file holds, in the order a person meets it: an account with no password is told the
 * command that sets one; a wrong password costs one of three attempts; the right one records a five
 * minute proof for that action and nothing else; and the third wrong one locks the action rather
 * than the session, so the right password is refused too until the lock lifts.
 *
 * `data.export` and the other actions are used rather than the billing ones on purpose: the gate is
 * one module for eleven actions, and the money call sites are covered where they live.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-step-up-password-')), 'api.db')

const ORIGIN = 'http://localhost:3000'
const PASSWORD = 'a passphrase long enough to keep'

let dbm: typeof import('@learning-hub/db')
let route: typeof import('@/server/handlers/auth/step-up/route')
let passwords: typeof import('@learning-hub/db/repos/auth-password')
let owner: TestOwner
let sessionId: string

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  route = await import('@/server/handlers/auth/step-up/route')
  passwords = await import('@learning-hub/db/repos/auth-password')
  owner = await makeTestOwner({ origin: ORIGIN })
  sessionId = dbm.listUserSessions(owner.actorId)[0]!.id
})

const post = (body: Record<string, unknown>) =>
  route.POST(owner.request('/api/auth/step-up', { method: 'POST', json: { sessionId, ...body } }))

describe('before a password is set', () => {
  it('refuses with the setup step rather than a wrong password, and names the command', async () => {
    const res = await post({ action: 'data.export', password: PASSWORD })
    expect(res.status).toBe(409)
    const body = (await res.json()) as { code?: string; detail?: { howToSet?: string } }
    expect(body.code).toBe('stepup.password_not_set')
    expect(body.detail?.howToSet).toBe('learning-hub auth password')
    expect(dbm.checkStepUp({ sessionId, action: 'data.export' }).allowed).toBe(false)
  })

  it('says a password is required at all when the body carries none', async () => {
    const res = await post({ action: 'data.export' })
    expect(res.status).toBe(422)
    expect(((await res.json()) as { code?: string }).code).toBe('stepup.password_required')
  })

  it('reports on the read that no password is set', async () => {
    const res = await route.GET(
      owner.request(`/api/auth/step-up?sessionId=${sessionId}&action=data.export`),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ passwordSet: false, allowed: false })
  })
})

describe('with a password set', () => {
  beforeAll(() => {
    passwords.setPassword({ actorId: owner.actorId, password: PASSWORD })
  })

  it('reports it on the read', async () => {
    const res = await route.GET(
      owner.request(`/api/auth/step-up?sessionId=${sessionId}&action=data.export`),
    )
    expect(await res.json()).toMatchObject({ passwordSet: true })
  })

  it('refuses the wrong password and spends one of the three attempts', async () => {
    const res = await post({ action: 'token.write', password: 'not the passphrase' })
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string; detail?: { attemptsLeft?: number } }
    expect(body.code).toBe('stepup.wrong_password')
    expect(body.detail?.attemptsLeft).toBe(2)
    expect(dbm.checkStepUp({ sessionId, action: 'token.write' }).allowed).toBe(false)
  })

  it('records a proof for that action when the password matches', async () => {
    const res = await post({ action: 'workspace.delete', password: PASSWORD })
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ required: true, allowed: true, passwordSet: true })
    // The proof is the fact the money gate reads, so the assertion that matters is the one on the
    // store and not on the reply.
    expect(dbm.checkStepUp({ sessionId, action: 'workspace.delete' }).allowed).toBe(true)
    // And it is that action's proof and no other: a settlement cannot be authorized by a proof taken
    // for a workspace deletion.
    expect(dbm.checkStepUp({ sessionId, action: 'billing.settle' }).allowed).toBe(false)
  })

  it('locks the action on the third wrong password, and refuses the right one while locked', async () => {
    for (const expected of [403, 403, 423]) {
      const res = await post({ action: 'ownership.transfer', password: 'wrong every time' })
      expect(res.status).toBe(expected)
    }
    const locked = await post({ action: 'ownership.transfer', password: PASSWORD })
    expect(locked.status).toBe(423)
    const body = (await locked.json()) as { code?: string; detail?: { lockedUntil?: string } }
    expect(body.code).toBe('stepup.locked')
    expect(body.detail?.lockedUntil).toBeTruthy()
    // The lock is the action's, not the session's: the proof taken above still stands.
    expect(dbm.checkStepUp({ sessionId, action: 'workspace.delete' }).allowed).toBe(true)
  })

  it('does not let one caller take a proof for another actor\'s session', async () => {
    const foreign = dbm.startSession({
      actorId: 'actor_someone_else',
      kind: 'browser',
      deviceLabel: 'someone else',
    }).id
    const res = await route.POST(
      owner.request('/api/auth/step-up', {
        method: 'POST',
        json: { sessionId: foreign, action: 'data.export', password: PASSWORD },
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('actor_mismatch')
    expect(dbm.checkStepUp({ sessionId: foreign, action: 'data.export' }).allowed).toBe(false)
  })
})
