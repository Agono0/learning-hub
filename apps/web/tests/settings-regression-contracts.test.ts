import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'settings-regressions-')), 'test.db')
const provider = vi.hoisted(() => ({ generateText: vi.fn() }))
// The route imports the registry module directly (#4814), so that is the seam: a mock of the
// package index no longer reaches it and the route built a real client with no key.
vi.mock('@learning-hub/core/ai/registry', async (original) => ({
  ...(await original<typeof import('@learning-hub/core/ai/registry')>()),
  getAIClient: (options: { provider: string }) => (options.provider === 'none' ? null : provider),
}))
let settings: typeof import('@/server/handlers/settings/route')
let atRest: typeof import('@/server/handlers/settings/at-rest/route')
let store: typeof import('@learning-hub/db')
const request = (body: unknown) =>
  new Request('http://localhost/api/settings', {
    method: 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
beforeAll(async () => {
  store = await import('@learning-hub/db')
  settings = await import('@/server/handlers/settings/route')
  atRest = await import('@/server/handlers/settings/at-rest/route')
})

describe('provider connection test responses (#3196 lead 11)', () => {
  it('reports manual mode as an unsuccessful test without calling a provider', async () => {
    provider.generateText.mockReset()
    const response = await settings.POST(
      request({ action: 'test', settings: { aiProvider: 'none', aiModel: '' } }),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      ok: false,
      error: expect.stringContaining('manual mode'),
    })
    expect(provider.generateText).not.toHaveBeenCalled()
  })
  it('reports provider failure in the successful HTTP envelope, never as a successful test', async () => {
    provider.generateText.mockRejectedValueOnce(new Error('Connection refused by test provider'))
    const response = await settings.POST(
      request({ action: 'test', settings: { aiProvider: 'openai', aiModel: 'test-model' } }),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      ok: false,
      error: 'Connection refused by test provider',
    })
    expect(provider.generateText).toHaveBeenCalledWith({ prompt: 'Reply with the single word: OK' })
  })
  it('returns a bounded trimmed reply on success', async () => {
    provider.generateText.mockResolvedValueOnce('  OK  ')
    const response = await settings.POST(
      request({ action: 'test', settings: { aiProvider: 'openai', aiModel: 'test-model' } }),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      ok: true,
      reply: 'OK',
      latencyMs: expect.any(Number),
    })
  })
})

describe('at-rest route transitions (#3196 lead 12)', () => {
  it('refuses conversion without a running job and disable while off', async () => {
    for (const [action, code] of [
      ['convert', 'bad_transition'],
      ['disable', 'not_on'],
    ] as const) {
      const response = await atRest.POST(request({ action }))
      expect(response.status).toBe(409)
      expect(await response.json()).toMatchObject({ code })
    }
    expect(store.vaultAtRestRepo.getAtRestView().mode).toBe('off')
  })
  it('finishes the table conversion, flips the mode, and refuses enabling an enabled vault', async () => {
    const params = {
      v: 1,
      kdf: 'PBKDF2-SHA256',
      iterations: 1,
      salt: 'test-salt',
      checkIv: 'test-iv',
      check: 'test-check',
    }
    const start = await atRest.POST(request({ action: 'enable', params }))
    expect(start.status).toBe(200)
    expect((await start.json()).job.state).toBe('running')
    const duplicate = await atRest.POST(request({ action: 'enable', params }))
    expect(duplicate.status).toBe(409)
    expect(await duplicate.json()).toMatchObject({ code: 'bad_transition' })
    const total = store.vaultAtRestRepo.convertibleTableCount()
    let steps = 0
    while (store.vaultAtRestRepo.getAtRestView().job.state === 'running' && steps <= total) {
      const response = await atRest.POST(request({ action: 'convert', batch: 1 }))
      expect(response.status).toBe(200)
      steps += 1
    }
    const view = store.vaultAtRestRepo.getAtRestView()
    expect(steps).toBeGreaterThan(0)
    expect(steps).toBeLessThanOrEqual(total + 1)
    expect(view.mode).toBe('on')
    expect(view.job.state).not.toBe('running')
    const again = await atRest.POST(request({ action: 'enable', params }))
    expect(again.status).toBe(409)
    expect(await again.json()).toMatchObject({ code: 'already_on' })
    const convert = await atRest.POST(request({ action: 'convert' }))
    expect(convert.status).toBe(409)
  })
})
