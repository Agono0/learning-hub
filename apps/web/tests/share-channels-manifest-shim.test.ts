/**
 * The Next route file for the public manifest, not the handler behind it.
 *
 * The shim is an adapter: the handler takes `(req, channelId: string)` because the headless server
 * calls it that way, while Next calls a route with `(req, ctx)`. The failure mode of an adapter is
 * that it hands the wrong thing in as the channel id and every channel gets the same document while
 * still answering 200, so this test asserts each channel gets its own manifest, and that the dynamic
 * segment is decoded.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sc-shim-')), 'a.db')

type Shim = {
  GET: (req: Request, ctx: { params: Promise<{ channelId: string }> }) => Promise<Response>
}
let shim: Shim
let publish: { POST: (req: Request) => Promise<Response> }

async function hostChannel(channelId: string, title: string) {
  const created = await publish.POST(
    new Request('http://localhost/api/share-channels', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
      body: JSON.stringify({
        action: 'create',
        channelId,
        type: 'deck',
        title,
        authorHandle: 'tester',
        visibility: 'link',
        items: [{ id: 'i1', content: { front: 'Q', back: 'A' } }],
        changelog: 'Initial publication',
      }),
    }),
  )
  const { manifest } = (await created.json()) as { manifest: unknown }
  await publish.POST(
    new Request('http://localhost/api/share-channels', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
      body: JSON.stringify({ action: 'host', manifest }),
    }),
  )
}

function callShim(rawChannelId: string) {
  return shim.GET(new Request(`http://localhost/share/channels/${rawChannelId}/manifest`), {
    params: Promise.resolve({ channelId: rawChannelId }),
  })
}

beforeAll(async () => {
  shim = (await import('../app/share/channels/[channelId]/manifest/route')) as Shim
  publish = (await import('../src/server/handlers/share-channels/route')) as {
    POST: (req: Request) => Promise<Response>
  }
  await hostChannel('ch-shim-one', 'Channel one')
  await hostChannel('ch-shim-two', 'Channel two')
})

describe('app/share/channels/[channelId]/manifest/route', () => {
  it('gives each channel its own manifest rather than one shared document', async () => {
    const one = await callShim('ch-shim-one')
    const two = await callShim('ch-shim-two')
    expect(one.status).toBe(200)
    expect(two.status).toBe(200)
    const oneBody = (await one.json()) as { channelId?: string; title?: string }
    const twoBody = (await two.json()) as { channelId?: string; title?: string }
    expect(oneBody.channelId).toBe('ch-shim-one')
    expect(twoBody.channelId).toBe('ch-shim-two')
    expect(oneBody.title).toBe('Channel one')
    expect(twoBody.title).toBe('Channel two')
    expect(JSON.stringify(oneBody)).not.toBe(JSON.stringify(twoBody))
  })

  it('decodes the dynamic segment before the handler sees it', async () => {
    const res = await callShim('ch%2Dshim%2Done')
    expect(res.status).toBe(200)
    const body = (await res.json()) as { channelId?: string }
    expect(body.channelId).toBe('ch-shim-one')
  })
})
