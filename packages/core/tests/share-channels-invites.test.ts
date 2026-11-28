import { describe, expect, it } from 'vitest'

import { createChannel, issueInviteToken } from '../src/share-channels/engine'
import {
  hashInviteToken,
  inviteTokenMatches,
  isInviteTokenFormat,
} from '../src/share-channels/invites'
import { serveChannelManifest } from '../src/share-channels/serve'

const secret = 'a-long-enough-secret'

function linkChannel() {
  return createChannel({
    channelId: 'ch-link',
    type: 'deck',
    title: 'Link',
    authorHandle: 'a',
    visibility: 'link',
    items: [{ id: 'i1', content: { front: 'f', back: 'b' } }],
    now: '2026-01-01T00:00:00Z',
  })
}

function inviteChannel() {
  return createChannel({
    channelId: 'ch-invite',
    type: 'deck',
    title: 'Invite',
    authorHandle: 'a',
    visibility: 'invite',
    items: [{ id: 'i1', content: { front: 'f', back: 'b' } }],
    now: '2026-01-01T00:00:00Z',
  })
}

describe('invite token helpers', () => {
  it('hashes deterministically and matches constant-time', () => {
    const token = issueInviteToken('ch-invite', secret)
    expect(isInviteTokenFormat(token)).toBe(true)
    expect(hashInviteToken(token)).toBe(hashInviteToken(token))
    expect(inviteTokenMatches(token, [hashInviteToken(token)])).toBe(true)
    expect(inviteTokenMatches(token, [hashInviteToken('lh2.zzzzzzzzzzzzzzzzzzzzzz')])).toBe(false)
  })

  it('rejects old-format and empty tokens', () => {
    expect(isInviteTokenFormat('lh1.abc')).toBe(false)
    expect(isInviteTokenFormat('')).toBe(false)
    expect(inviteTokenMatches('', [])).toBe(false)
  })
})

describe('serveChannelManifest', () => {
  it('serves a link channel with an ETag and 304 on a match', () => {
    const manifest = linkChannel()
    const first = serveChannelManifest({ manifest })
    expect(first.status).toBe(200)
    expect(first.headers['etag']).toBeDefined()
    expect(first.headers['cache-control']).toContain('public')
    const again = serveChannelManifest({
      manifest,
      ifNoneMatch: first.headers['etag'] ?? null,
    })
    expect(again.status).toBe(304)
    expect(again.body).toBeNull()
  })

  it('answers 404 before any content for invite channels without a live invite', () => {
    const manifest = inviteChannel()
    const missing = serveChannelManifest({ manifest, isInviteAllowed: () => true })
    expect(missing).toEqual({
      status: 404,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      body: null,
    })
    const badFormat = serveChannelManifest({
      manifest,
      token: 'not-a-token',
      isInviteAllowed: () => true,
    })
    expect(badFormat.status).toBe(404)
    const notAllowed = serveChannelManifest({
      manifest,
      token: issueInviteToken('ch-invite', secret),
      isInviteAllowed: () => false,
    })
    expect(notAllowed.status).toBe(404)
    expect(notAllowed.headers['etag']).toBeUndefined()
  })

  it('serves an invite channel to a live invite and never caches it', () => {
    const manifest = inviteChannel()
    const token = issueInviteToken('ch-invite', secret)
    const ok = serveChannelManifest({ manifest, token, isInviteAllowed: () => true })
    expect(ok.status).toBe(200)
    expect(ok.headers['cache-control']).toBe('no-store')
    expect(ok.headers['etag']).toBeUndefined()
    expect(ok.body).not.toContain(token)
  })

  it('answers 404 for a channel that is not hosted', () => {
    expect(serveChannelManifest({ manifest: null }).status).toBe(404)
  })
})
