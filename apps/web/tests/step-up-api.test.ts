/**
 * Step-up API (PRM-351). The GET answers what the gate would decide, and an unlisted action is
 * never asked. The POST refuses: no proof is stored and no attempt is counted until a credential
 * can be verified, so a client cannot arm a money action with a string it wrote itself.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { STEP_UP_VERIFICATION_UNAVAILABLE } from '@learning-hub/core/auth/index'
import { OwnerRequest as Request } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-step-up-api-')), 'q.db')

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handler = typeof import('@/server/handlers/auth/step-up/route')

let H: Handler

beforeAll(async () => {
  H = await import('@/server/handlers/auth/step-up/route')
})

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the API returns nested decisions
const readJson = async (res: Response) => (await res.json()) as Record<string, any>
const check = async (sessionId: string, action: string) =>
  readJson(
    await H.GET(
      new Request(
        url(`/api/auth/step-up?sessionId=${sessionId}&action=${encodeURIComponent(action)}`),
      ),
    ),
  )

describe('GET', () => {
  it('asks for a proof when the action is on the list and none exists', async () => {
    const body = await check('s-get', 'workspace.delete')
    expect(body).toMatchObject({ required: true, allowed: false, reason: 'no_proof' })
    expect(body.windowMinutes).toBe(5)
    // The list grows as actions are added (6 then, 11 now), so pin the ones these tests rely on.
    expect(body.actions).toEqual(
      expect.arrayContaining([
        'workspace.delete',
        'data.export',
        'ownership.transfer',
        'token.write',
      ]),
    )
  })

  it('asks nothing of an action that is not on the list', async () => {
    const body = await check('s-get', 'page.rename')
    expect(body).toMatchObject({ required: false, allowed: true })
  })

  it('refuses an empty session id', async () => {
    const res = await H.GET(new Request(url('/api/auth/step-up?sessionId=&action=data.export')))
    expect(res.status).toBeGreaterThanOrEqual(400)
  })
})

describe('POST', () => {
  // This route refuses every POST until a credential can be verified, so nothing is stored and no
  // attempt is counted, whatever the body says. The block this replaces asserted the opposite: it
  // posted `outcome: 'success'` with any password and expected a stored proof with `allowed: true`,
  // and posted `outcome: 'failure'` to drive the lock. That was the defect written down as an
  // expectation, because a string the client chose picked which row was written. It is rewritten
  // to assert the refusal rather than deleted, so the fix cannot be undone by a green build.
  const refuse = (body: Record<string, unknown>) =>
    H.POST(new Request(url('/api/auth/step-up'), post(body)))

  it('refuses a proof it cannot verify, in a code the screens can match', async () => {
    const res = await refuse({ sessionId: 's-post', action: 'data.export', method: 'password' })
    expect(res.status).toBe(501)
    expect(await readJson(res)).toMatchObject({
      code: STEP_UP_VERIFICATION_UNAVAILABLE,
      detail: { reason: 'verification_unavailable' },
    })
  })

  it('records nothing, so the action still has no proof and all three attempts', async () => {
    await refuse({ sessionId: 's-none', action: 'token.write', method: 'password' })
    expect(await check('s-none', 'token.write')).toMatchObject({
      required: true,
      allowed: false,
      reason: 'no_proof',
      attemptsLeft: 3,
    })
  })

  it('does not honour an outcome a client writes into the body', async () => {
    // The old body shape still parses - an unknown key is stripped - and it changes nothing.
    const res = await refuse({
      sessionId: 's-post',
      action: 'data.export',
      method: 'password',
      outcome: 'success',
    })
    expect(res.status).toBe(501)
    expect(await check('s-post', 'data.export')).toMatchObject({
      allowed: false,
      reason: 'no_proof',
    })
  })

  it('does not let a failure the client chose burn an attempt or lock the action', async () => {
    for (let i = 0; i < 4; i += 1) {
      await refuse({
        sessionId: 's-lock',
        action: 'token.write',
        method: 'password',
        outcome: 'failure',
      })
    }
    expect(await check('s-lock', 'token.write')).toMatchObject({
      reason: 'no_proof',
      attemptsLeft: 3,
    })
  })

  it('refuses an action that is not on the list before it answers about proof', async () => {
    const res = await refuse({ sessionId: 's-post', action: 'page.rename', method: 'password' })
    expect(res.status).toBe(400)
  })
})
