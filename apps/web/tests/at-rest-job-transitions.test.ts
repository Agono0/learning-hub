/**
 * The at-rest conversion job's three refusals and its finish.
 *
 * `POST /api/settings/at-rest` had no test at all (it appeared only in
 * `apps/web/tests/fixtures/undeclared-routes.json`). The unasserted branches were the three
 * refusals - already on, not on, no conversion running - and the completion flip: a job that starts
 * a rewrite it should have refused, or that stops reaching `finishAtRestJob()`, leaves the job stuck
 * or the mode disagreeing with the tables it rewrote, and the route still answers `ok: true`, which
 * the settings panel reads as progress.
 *
 * Refs #3196 (row 12).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-at-rest-')), 'api.db')

const ORIGIN = 'http://localhost:3000'

/** What the client derives and hands over: parameters only, never the passphrase or the key. */
const PARAMS = {
  v: 1 as const,
  kdf: 'PBKDF2-SHA256' as const,
  iterations: 100_000,
  salt: 'c2FsdC1mb3ItdGhlLXRlc3Q=',
  checkIv: 'aXYtZm9yLXRoZS10ZXN0',
  check: 'Y2hlY2stdmFsdWU=',
}

type Mod = typeof import('@/server/handlers/settings/at-rest/route')

let route: Mod
let owner: TestOwner

const ctx = { params: Promise.resolve({}) }
const post = (body: unknown) =>
  route.POST(owner.request('/api/settings/at-rest', { method: 'POST', json: body }), ctx)

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  route = await import('@/server/handlers/settings/at-rest/route')
})

describe('before anything is running', () => {
  it('refuses a conversion with no job', async () => {
    const res = await post({ action: 'convert' })
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ code: 'bad_transition' })
  })

  it('refuses to turn encryption off while it is off', async () => {
    const res = await post({ action: 'disable' })
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ code: 'not_on' })
  })
})

describe('once enabled', () => {
  it('starts the rewrite toward encrypted', async () => {
    const res = await post({ action: 'enable', params: PARAMS })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { mode: string; job: { state: string } }
    expect(body.mode).toBe('off')
    expect(body.job.state).toBe('running')
  })

  it('refuses a second enable while the first run is in flight', async () => {
    // The mode only flips when the last table finishes, so this is the state machine refusing a
    // second start, not the route's `already_on` branch: the two are different refusals.
    const res = await post({ action: 'enable', params: PARAMS })
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ code: 'bad_transition' })
  })

  it('finishes the last table, and the mode flips with it', async () => {
    let state = 'running'
    for (let i = 0; i < 200 && state === 'running'; i += 1) {
      const res = await post({ action: 'convert', batch: 16 })
      expect(res.status).toBe(200)
      const body = (await res.json()) as { mode: string; job: { state: string } }
      state = body.job.state
      if (state !== 'running') expect(body.mode).toBe('on')
    }
    expect(state).not.toBe('running')
    const view = (await (await route.GET(owner.request('/api/settings/at-rest'), ctx)).json()) as {
      mode: string
      job: { state: string }
    }
    expect(view.mode).toBe('on')
    expect(view.job.state).not.toBe('running')
  })

  it('refuses an enable once the mode is on', async () => {
    const res = await post({ action: 'enable', params: PARAMS })
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ code: 'already_on' })
  })
})
