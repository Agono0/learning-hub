import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { createChannel } from '@learning-hub/core/share-channels/engine'
const seam = vi.hoisted(() => ({ fetch: vi.fn() }))
vi.mock('../../cli/src/net/share-fetch', () => ({ shareChannelFetch: seam.fetch }))
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cli-pin-')), 'a.db')
let run: (args: string[]) => void | Promise<void>
let db: typeof import('@learning-hub/db')
beforeAll(async () => {
  db = await import('@learning-hub/db')
  run = (await import('../../cli/src/commands/share-channels')).shareChannelCommands[0]!.run
})
afterEach(() => {
  vi.restoreAllMocks()
  seam.fetch.mockReset()
})
const manifest = (channelId: string) =>
  createChannel({
    channelId,
    type: 'deck',
    title: channelId,
    authorHandle: 'tester',
    visibility: 'link',
    items: [{ id: 'one', content: { front: 'q', back: 'a' } }],
  })
function subscribe(channelId: string, host: string) {
  const m = manifest(channelId)
  const store = new db.DbChannelSyncStore()
  store.saveSubscription({
    channelId,
    localVersion: 1,
    subscribedAt: new Date().toISOString(),
    lastSyncAt: null,
  })
  db.setSubscriptionHost(channelId, host)
  return m
}
describe('CLI share sync pinned fetch wiring', () => {
  it('routes single and batch sync through the pinned seam', async () => {
    const global = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new Error('global fetch must not run'))
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const m = subscribe('cli-pin', 'https://hub.example')
    seam.fetch.mockImplementation(
      async () =>
        new Response(JSON.stringify(m), { headers: { 'content-type': 'application/json' } }),
    )
    await run(['sync', m.channelId, '--json'])
    expect(seam.fetch.mock.calls[0][0]).toBe('https://hub.example/share/channels/cli-pin/manifest')
    await run(['sync-all', '--json'])
    expect(seam.fetch).toHaveBeenCalledTimes(2)
    expect(global).not.toHaveBeenCalled()
  })
  it('refuses a stored private host before calling the seam', async () => {
    const output = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const m = subscribe('cli-private', 'https://10.0.0.1')
    await run(['sync', m.channelId, '--json'])
    expect(JSON.parse(output.mock.calls[0]![0]).record.errorCode).toBe('host-refused')
    expect(seam.fetch).not.toHaveBeenCalled()
  })
})
