/**
 * Taking a published channel down (spec 10.109, WDN-001).
 *
 * The point of these tests is what closing does NOT do: it never touches a
 * subscriber's copy, and a dead link answers honestly without teasing content.
 */
import { describe, expect, it } from 'vitest'
import { createChannel } from '../src/share-channels/engine'
import { closeChannel, isChannelClosed, takedownConfirm } from '../src/share-channels/close'
import { serveChannelManifest } from '../src/share-channels/serve'

function manifest(visibility: 'link' | 'invite' = 'link') {
  return createChannel({
    channelId: 'ch-close',
    type: 'deck',
    title: 'Close Deck',
    authorHandle: 'heron',
    visibility,
    items: [{ id: 'i1', content: { front: 'Q?', back: 'A' } }],
    now: '2026-01-01T00:00:00Z',
  })
}

describe('closing a channel', () => {
  it('records when the publisher acted and stays closed', () => {
    const open = manifest()
    expect(isChannelClosed(open)).toBe(false)
    const closed = closeChannel(open, '2026-02-01T00:00:00Z')
    expect(closed.closedAt).toBe('2026-02-01T00:00:00Z')
    expect(isChannelClosed(closed)).toBe(true)
  })

  it('is idempotent: a retry cannot rewrite when the publisher acted', () => {
    const once = closeChannel(manifest(), '2026-02-01T00:00:00Z')
    const twice = closeChannel(once, '2026-03-01T00:00:00Z')
    expect(twice.closedAt).toBe('2026-02-01T00:00:00Z')
  })

  it('serves a dead link honestly, with none of the content', () => {
    const closed = closeChannel(manifest(), '2026-02-01T00:00:00Z')
    const res = serveChannelManifest({ manifest: closed })
    expect(res.status).toBe(410)
    expect(res.headers['cache-control']).toBe('no-store')
    const body = JSON.parse(res.body ?? '{}')
    expect(body.closed).toBe(true)
    expect(body.message).toBe('This deck is no longer shared.')
    expect(JSON.stringify(body)).not.toContain('Close Deck')
    expect(JSON.stringify(body)).not.toContain('Q?')
    expect(body.versions).toBeUndefined()
  })

  it('answers a closed invite channel the same way, invite or not', () => {
    const closed = closeChannel(manifest('invite'), '2026-02-01T00:00:00Z')
    const res = serveChannelManifest({
      manifest: closed,
      token: 'lh-inv-abcdefghijklmnop',
      isInviteAllowed: () => true,
    })
    expect(res.status).toBe(410)
  })

  it('leaves an open channel serving as before', () => {
    const res = serveChannelManifest({ manifest: manifest() })
    expect(res.status).toBe(200)
    expect(JSON.parse(res.body ?? '{}').title).toBe('Close Deck')
  })

  it('states the three consequences the confirm has to name', () => {
    const confirm = takedownConfirm(manifest(), '2026-02-01T00:00:00Z')
    expect(confirm.title).toBe('Close Deck')
    expect(confirm.linkCloses).toBe(true)
    expect(confirm.copiesStay).toBe(true)
    expect(confirm.oneWay).toBe(true)
  })
})
