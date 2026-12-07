/**
 * Deleting a deck closes the channels it was published to (spec 10.109 rule 6),
 * and the confirm is told what it would close before anything happens.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-ch-')), 'd.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

type DeckHandler = {
  DELETE: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>
}
let deckRoute: DeckHandler
let shareRoute: { POST: (req: Request) => Promise<Response> }
let dbpkg: typeof import('@learning-hub/db')
let core: typeof import('@learning-hub/core')
let owner: import('./helpers/principal').TestOwner

beforeAll(async () => {
  deckRoute = await import('../src/server/handlers/decks/[id]/route')
  shareRoute = await import('../src/server/handlers/share-channels/route')
  dbpkg = await import('@learning-hub/db')
  core = await import('@learning-hub/core')
  owner = await (await import('./helpers/owner-auth')).testOwner()
})

async function hostChannel(channelId: string): Promise<void> {
  const manifest = core.createChannel({
    channelId,
    type: 'deck',
    title: `Channel ${channelId}`,
    authorHandle: 'heron',
    visibility: 'link',
    items: [{ id: 'i1', content: { front: 'Q', back: 'A' } }],
    now: '2026-01-01T00:00:00Z',
  })
  const res = await shareRoute.POST(
    new Request('http://localhost/api/share-channels', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'host', manifest }),
    }),
  )
  expect(res.status).toBe(200)
}

function del(deckId: number, query = '') {
  return deckRoute.DELETE(owner.request(`/api/decks/${deckId}${query}`, { method: 'DELETE' }), {
    params: Promise.resolve({ id: String(deckId) }),
  })
}

describe('deleting a deck', () => {
  it('previews what it would close, then closes it in the same act', async () => {
    const deckId = dbpkg.findOrCreateDeck({ workspaceId: null }, 'Deck With A Link').id
    await hostChannel('chan-live')
    await hostChannel('chan-quiet')
    dbpkg.setHostedChannelSourceDeck('chan-live', deckId)
    dbpkg.setHostedChannelSourceDeck('chan-quiet', deckId)

    const previewRes = await del(deckId, '?preview=1')
    expect(previewRes.status).toBe(200)
    const preview = (await previewRes.json()) as {
      sharedChannels: number
      channels: { channelId: string; title: string }[]
    }
    expect(preview.sharedChannels).toBe(2)
    expect(preview.channels.map((c) => c.channelId).sort()).toEqual(['chan-live', 'chan-quiet'])
    // Nothing closed yet: the confirm is a question, not an act.
    expect(dbpkg.getHostedChannel('chan-live')?.closedAt ?? null).toBeNull()

    const res = await del(deckId)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; closedChannels: string[] }
    expect(body.closedChannels.sort()).toEqual(['chan-live', 'chan-quiet'])
    expect(dbpkg.getHostedChannel('chan-live')?.closedAt).toBeTruthy()
  })

  it('leaves a channel of another deck alone', async () => {
    const deckId = dbpkg.findOrCreateDeck({ workspaceId: null }, 'Deck To Delete').id
    const otherId = dbpkg.findOrCreateDeck({ workspaceId: null }, 'Deck To Keep').id
    await hostChannel('chan-mine')
    await hostChannel('chan-theirs')
    dbpkg.setHostedChannelSourceDeck('chan-mine', deckId)
    dbpkg.setHostedChannelSourceDeck('chan-theirs', otherId)

    const res = await del(deckId)
    expect(((await res.json()) as { closedChannels: string[] }).closedChannels).toEqual([
      'chan-mine',
    ])
    expect(dbpkg.getHostedChannel('chan-theirs')?.closedAt ?? null).toBeNull()
  })
})
