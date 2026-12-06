/**
 * The "test this provider" action answers 200 with `{ ok: false }` when it fails, and says why.
 *
 * `POST /api/settings` is the settings screen's test button. It has two failure shapes that look
 * the same to the caller and must not: manual mode (`aiProvider: 'none'`, which needs no
 * connection) and a provider whose call throws. No test posted to this handler at all -
 * `tests/routes-smoke.test.ts` exercises PUT only - so a change that started answering `ok: true`
 * for a failed test, or a 500 the screen reads as a crash, went unnoticed.
 *
 * Refs #3196 (row 11).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-provider-test-')), 'api.db')

const ORIGIN = 'http://localhost:3000'

type Mod = typeof import('@/server/handlers/settings/route')

let route: Mod
let owner: TestOwner

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  route = await import('@/server/handlers/settings/route')
})

const ctx = { params: Promise.resolve({}) }

describe('manual mode', () => {
  it('is not a failed connection, and the answer says so', async () => {
    const res = await route.POST(
      owner.request('/api/settings', {
        method: 'POST',
        json: { action: 'test', settings: { aiProvider: 'none', aiModel: '' } },
      }),
      ctx,
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; error?: string }
    expect(body.ok).toBe(false)
    expect(body.error).toContain('manual mode')
  })
})

describe('a provider whose call throws', () => {
  it('answers 200 with ok:false and the reason, not a 500', async () => {
    const res = await route.POST(
      owner.request('/api/settings', {
        method: 'POST',
        json: {
          action: 'test',
          settings: {
            aiProvider: 'openai',
            aiModel: 'gpt-4o-mini',
            // Port 9 (discard) refuses the connection at once: the call fails inside the handler
            // without a network round trip that could hang the test.
            aiBaseUrl: 'http://127.0.0.1:9/v1',
            aiApiKey: 'test-key',
          },
        },
      }),
      ctx,
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; error?: string; reply?: string }
    expect(body.ok).toBe(false)
    expect(typeof body.error).toBe('string')
    expect(body.error).not.toContain('manual mode')
  })
})
