/**
 * Subscriber-side share-channels actions on the web handler: the same steps,
 * tables and merge rules the headless server uses. A deck is published from
 * the library, hosted, joined, imported into the library, then left; the
 * imported deck survives leaving the channel.
 */
import { type Body } from './helpers/json'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sc-actions-')), 'a.db')

type Handler = { POST: (req: Request) => Promise<Response> }
let route: Handler
let dbmod: typeof import('@learning-hub/db')

async function post(body: unknown): Promise<{ status: number; json: Body }> {
  const res = await route.POST(
    new Request('http://localhost/api/share-channels', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
      body: JSON.stringify(body),
    }),
  )
  return { status: res.status, json: await res.json() }
}

beforeAll(async () => {
  dbmod = await import('@learning-hub/db')
  route = await import('../src/server/handlers/share-channels/route')
})

describe('share-channels subscriber actions', () => {
  it('publishes from a deck, subscribes, imports and leaves', async () => {
    const deck = dbmod.findOrCreateDeck({ workspaceId: null }, 'Share Test Deck', {})
    dbmod.createBasicCards(deck.id, 'Capital of France :: Paris\n2 + 2 :: 4', {})

    const published = await post({
      action: 'publish-from-library',
      deckId: deck.id,
      channelId: 'ch-share-test',
      title: 'Share Test Deck',
      authorHandle: 'tester',
      visibility: 'link',
    })
    expect(published.status).toBe(200)
    expect(published.json.ok).toBe(true)
    const manifest = published.json.manifest
    expect(manifest.currentVersion).toBe(1)

    const hosted = await post({ action: 'host', manifest })
    expect(hosted.status).toBe(200)

    const before = await post({ action: 'subscriptions' })
    expect(before.json.subscriptions).toEqual([])

    const joined = await post({
      action: 'subscribe',
      manifest,
      hostBaseUrl: 'https://hub.example',
    })
    expect(joined.status).toBe(200)
    expect(joined.json.localVersion).toBe(1)
    expect(joined.json.itemCount).toBe(2)

    const duplicate = await post({
      action: 'subscribe',
      manifest,
      hostBaseUrl: 'https://hub.example',
    })
    expect(duplicate.status).toBe(409)

    const roster = await post({ action: 'subscriptions' })
    expect(roster.json.subscriptions).toHaveLength(1)
    expect(roster.json.subscriptions[0]).toMatchObject({
      channelId: 'ch-share-test',
      localVersion: 1,
      hostBaseUrl: 'https://hub.example',
      hasPending: false,
    })
    // The subscriber's invite token is never part of a roster read.
    expect(JSON.stringify(roster.json)).not.toContain('inviteToken')

    const imported = await post({ action: 'import', channelId: 'ch-share-test' })
    expect(imported.status).toBe(200)
    expect(imported.json.ok).toBe(true)
    const importedDeckId = imported.json.deckId as number
    expect(importedDeckId).toBeGreaterThan(0)

    const left = await post({
      action: 'unsubscribe',
      channelId: 'ch-share-test',
      outcome: 'keep',
    })
    expect(left.json.ok).toBe(true)
    expect(left.json.stateLine).toMatch(/kept/i)

    const after = await post({ action: 'subscriptions' })
    // The row stays, recorded (USB-001 rule 4): "did I ever follow that deck" keeps an answer.
    expect(after.json.subscriptions).toHaveLength(1)
    expect(after.json.subscriptions[0]).toMatchObject({
      channelId: 'ch-share-test',
      endOutcome: 'keep',
    })
    expect(after.json.subscriptions[0].endedAt).toBeTruthy()
    expect(after.json.subscriptions[0].endedLine).toMatch(/kept/i)
    // Leaving never deletes the deck the learner imported.
    expect(dbmod.getDeckSummaries().some((d) => d.id === importedDeckId)).toBe(true)
  })

  it('refuses to publish a deck with no transportable cards', async () => {
    const deck = dbmod.findOrCreateDeck({ workspaceId: null }, 'Empty Deck', {})
    const res = await post({
      action: 'publish-from-library',
      deckId: deck.id,
      channelId: 'ch-empty',
      authorHandle: 'tester',
      visibility: 'link',
    })
    expect(res.status).toBe(422)
    expect(res.json.error).toContain('no transportable cards')
  })

  it('refuses to import a channel it does not follow', async () => {
    const res = await post({ action: 'import', channelId: 'ch-missing' })
    expect(res.status).toBe(404)
  })

  it('merges a pasted manifest into the stored copy offline', async () => {
    const deck = dbmod.findOrCreateDeck({ workspaceId: null }, 'Offline Deck', {})
    dbmod.createBasicCards(deck.id, 'Only one :: answer', {})
    const published = await post({
      action: 'publish-from-library',
      deckId: deck.id,
      channelId: 'ch-offline',
      title: 'Offline Deck',
      authorHandle: 'tester',
      visibility: 'link',
    })
    const v1 = published.json.manifest
    await post({ action: 'subscribe', manifest: v1 })

    dbmod.createBasicCards(deck.id, 'Second card :: answer', {})
    const updated = await post({
      action: 'publish-from-library',
      deckId: deck.id,
      channelId: 'ch-offline',
      authorHandle: 'tester',
      visibility: 'link',
      manifest: v1,
      changelog: 'Added a card',
    })
    const v2 = updated.json.manifest
    expect(v2.currentVersion).toBe(2)

    const applied = await post({ action: 'apply-manifest', manifest: v2 })
    expect(applied.status).toBe(200)
    expect(applied.json.result.newVersion).toBe(2)

    const roster = await post({ action: 'subscriptions' })
    expect(roster.json.subscriptions[0].localVersion).toBe(2)
  })
})
