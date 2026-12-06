/**
 * "Test this provider" answers a shape, and a failed test is not a crash (#3196 row 11).
 *
 * `POST /api/settings` runs the configured provider once and answers `{ok:true, reply, latencyMs}`
 * on success, `{ok:false, error}` when the provider is `none`, and `{ok:false, error}` when the call
 * throws. Nothing tested any of the three: the settings suite exercises PUT, and the guard suite
 * asserts the anonymous 401 and that the owner is not refused. A failing test that started answering
 * `ok:true`, or a thrown provider that became a 500 the screen reads as a crash, would have been
 * invisible.
 *
 * The provider client is mocked at its module, because the point is the route's answer, not the
 * provider's.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-provider-test-')), 'r.db')

const registry = vi.hoisted(() => ({ getAIClient: vi.fn() }))
vi.mock('@learning-hub/core/ai/registry', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getAIClient: registry.getAIClient,
}))

let settings: typeof import('../src/server/handlers/settings/route')
let owner: TestOwner

beforeAll(async () => {
  owner = await makeTestOwner()
  settings = await import('../src/server/handlers/settings/route')
})

const post = (settingsBody: Record<string, unknown>) =>
  settings.POST(
    owner.request('/api/settings', {
      method: 'POST',
      json: { action: 'test', settings: { aiModel: 'some-model', ...settingsBody } },
    }),
  )

type Answer = { ok: boolean; reply?: string; latencyMs?: number; error?: string }

describe('testing a provider', () => {
  it('says manual mode is active when the provider is none', async () => {
    registry.getAIClient.mockReturnValue(null)
    const res = await post({ aiProvider: 'none' })
    expect(res.status).toBe(200)
    const body = (await res.json()) as Answer
    expect(body.ok).toBe(false)
    expect(body.error).toContain('manual mode')
  })

  it('reports a provider that throws as a failed test, not a crash', async () => {
    registry.getAIClient.mockReturnValue({
      generateText: async () => {
        throw new Error('401 from provider')
      },
    })
    const res = await post({ aiProvider: 'openai' })
    expect(res.status).toBe(200)
    const body = (await res.json()) as Answer
    expect(body.ok).toBe(false)
    // The raw provider message is the feature here: it is the person's own configuration.
    expect(body.error).toBe('401 from provider')
  })

  it('answers ok with the reply and a latency when the provider works', async () => {
    registry.getAIClient.mockReturnValue({ generateText: async () => 'OK' })
    const res = await post({ aiProvider: 'openai' })
    expect(res.status).toBe(200)
    const body = (await res.json()) as Answer
    expect(body.ok).toBe(true)
    expect(body.reply).toBe('OK')
    expect(typeof body.latencyMs).toBe('number')
  })
})
