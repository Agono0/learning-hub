import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { createChannel } from '@learning-hub/core/share-channels/engine'

const seam = vi.hoisted(() => ({ fetch: vi.fn() }))
vi.mock('../../mcp/src/net/share-fetch', () => ({ shareChannelFetch: seam.fetch }))
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-mcp-pin-')), 'a.db')
let tools: typeof import('../../mcp/src/tools/share-channels').shareChannelTools
let db: typeof import('@learning-hub/db')
beforeAll(async () => {
  db = await import('@learning-hub/db')
  tools = (await import('../../mcp/src/tools/share-channels')).shareChannelTools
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
async function call(name: string, args: Record<string, unknown>) {
  const result = await tools.find((tool) => tool.name === name)!.handler(args)
  return JSON.parse((result.content[0] as { text: string }).text)
}
describe('MCP share sync pinned fetch wiring', () => {
  it('passes single and batch sync through the share-specific seam, not global fetch', async () => {
    const global = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new Error('global fetch must not run'))
    const m = manifest('mcp-pin')
    await call('share_channel_subscribe', { manifest: m, hostBaseUrl: 'https://hub.example' })
    seam.fetch.mockImplementation(
      async () =>
        new Response(JSON.stringify(m), { headers: { 'content-type': 'application/json' } }),
    )
    expect((await call('share_channel_sync', { channelId: m.channelId })).ok).toBe(true)
    expect(seam.fetch.mock.calls[0][0]).toBe('https://hub.example/share/channels/mcp-pin/manifest')
    await call('share_channel_sync_all', {})
    expect(seam.fetch).toHaveBeenCalledTimes(2)
    expect(global).not.toHaveBeenCalled()
  })
  it('refuses a stored private host before calling the seam', async () => {
    const m = manifest('mcp-private')
    await call('share_channel_subscribe', { manifest: m, hostBaseUrl: 'https://10.0.0.1' })
    expect((await call('share_channel_sync', { channelId: m.channelId })).record.errorCode).toBe(
      'host-refused',
    )
    expect(seam.fetch).not.toHaveBeenCalled()
    db.removeChannelSubscription(m.channelId)
  })
})

it('both real host wrappers refuse DNS-to-private answers without global fetch', async () => {
  // Import actual modules despite the tool-wiring mock above.
  const mcp = await vi.importActual<typeof import('../../mcp/src/net/share-fetch')>(
    '../../mcp/src/net/share-fetch',
  )
  const cli = await import('../../cli/src/net/share-fetch')
  const global = vi
    .spyOn(globalThis, 'fetch')
    .mockRejectedValue(new Error('global fetch must not run'))
  for (const host of [mcp, cli]) {
    const fetch = host.createShareChannelFetch({
      resolve: async () => [{ address: '10.0.0.1', family: 4 }],
    })
    await expect(fetch('https://public.example/manifest')).rejects.toThrow('private or local')
  }
  expect(global).not.toHaveBeenCalled()
})
