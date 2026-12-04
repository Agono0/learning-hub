/**
 * Step-up API (PRM-351): a fresh proof lets an action through for five minutes, an unlisted
 * action is never asked, and three failures lock that action while other actions keep working.
 */
import { beforeAll, describe, expect, it } from 'vitest'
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
  it('stores a success and allows the action with the minutes left', async () => {
    const body = await readJson(
      await H.POST(
        new Request(
          url('/api/auth/step-up'),
          post({
            sessionId: 's-post',
            action: 'data.export',
            method: 'password',
            outcome: 'success',
          }),
        ),
      ),
    )
    expect(body.proof).toMatchObject({
      sessionId: 's-post',
      action: 'data.export',
      method: 'password',
    })
    expect(body.decision).toMatchObject({ allowed: true, minutesLeft: 5 })
  })

  it('does not let that proof cover another action', async () => {
    const body = await check('s-post', 'ownership.transfer')
    expect(body).toMatchObject({ allowed: false, reason: 'no_proof' })
  })

  it('counts a failure and reports the attempts left', async () => {
    const first = await readJson(
      await H.POST(
        new Request(
          url('/api/auth/step-up'),
          post({
            sessionId: 's-fail',
            action: 'token.write',
            method: 'password',
            outcome: 'failure',
          }),
        ),
      ),
    )
    expect(first.failure.lockedUntil).toBeNull()
    expect(first.decision.attemptsLeft).toBe(2)
  })

  it('locks the action on the third failure', async () => {
    const send = () =>
      H.POST(
        new Request(
          url('/api/auth/step-up'),
          post({
            sessionId: 's-fail',
            action: 'token.write',
            method: 'password',
            outcome: 'failure',
          }),
        ),
      )
    await send()
    const third = await readJson(await send())
    expect(third.failure.lockedUntil).toEqual(expect.any(String))
    expect(third.decision).toMatchObject({ allowed: false, reason: 'locked', attemptsLeft: 0 })
    expect((await check('s-fail', 'data.export')).reason).toBe('no_proof')
  })

  it('refuses an action that is not on the list', async () => {
    const res = await H.POST(
      new Request(
        url('/api/auth/step-up'),
        post({
          sessionId: 's-post',
          action: 'page.rename',
          method: 'password',
          outcome: 'success',
        }),
      ),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
  })

  it('clears the failures after a success', async () => {
    await readJson(
      await H.POST(
        new Request(
          url('/api/auth/step-up'),
          post({
            sessionId: 's-fail',
            action: 'token.write',
            method: 'passkey',
            outcome: 'success',
          }),
        ),
      ),
    )
    const body = await check('s-fail', 'token.write')
    expect(body).toMatchObject({ allowed: true, attemptsLeft: 3 })
  })
})
