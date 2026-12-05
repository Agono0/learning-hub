/** Spec 26 LSYN-053: pairing alone moves nothing, and out-of-scope requests are refused. */
import { describe, expect, it } from 'vitest'
import {
  authorizeChunkRequest,
  hasAnyShare,
  recordsInScope,
  type PeerScope,
} from '../src/local-sync/scope'

const pairedOnly: PeerScope = { peerId: 'peer-a' }
const sharing: PeerScope = {
  peerId: 'peer-a',
  workspaces: ['ws-1'],
  shares: ['share-deck-1'],
}

describe('pairing alone shares nothing (rule 1)', () => {
  it('knows a freshly paired peer has no share', () => {
    expect(hasAnyShare(pairedOnly)).toBe(false)
    expect(hasAnyShare(sharing)).toBe(true)
  })

  it('refuses every request from a paired-only peer', () => {
    const verdict = authorizeChunkRequest(pairedOnly, { peerId: 'peer-a' })
    expect(verdict.allowed).toBe(false)
    if (verdict.allowed) return
    expect(verdict.reason).toBe('no_share')
    expect(verdict.message).toContain('nothing shared')
  })

  it('sends no records to a paired-only peer', () => {
    expect(
      recordsInScope(pairedOnly, [{ shareId: 'share-deck-1' }, { workspaceId: 'ws-1' }, {}]),
    ).toEqual([])
  })
})

describe('scope checking (rules 3 and 4)', () => {
  it('allows a granted share and a granted workspace', () => {
    expect(authorizeChunkRequest(sharing, { peerId: 'peer-a', shareId: 'share-deck-1' })).toEqual({
      allowed: true,
    })
    expect(authorizeChunkRequest(sharing, { peerId: 'peer-a', workspaceId: 'ws-1' })).toEqual({
      allowed: true,
    })
  })

  it('refuses a share that was never granted, and says why without content', () => {
    const verdict = authorizeChunkRequest(sharing, { peerId: 'peer-a', shareId: 'share-other' })
    expect(verdict.allowed).toBe(false)
    if (verdict.allowed) return
    expect(verdict.reason).toBe('out_of_scope')
    expect(verdict.message).toBe('local-sync: scope refused for peer peer-a: share not granted')
  })

  it('refuses an ungranted workspace', () => {
    const verdict = authorizeChunkRequest(sharing, { peerId: 'peer-a', workspaceId: 'ws-2' })
    expect(verdict.allowed).toBe(false)
    if (verdict.allowed) return
    expect(verdict.reason).toBe('out_of_scope')
  })

  it('refuses a request that names another peer', () => {
    const verdict = authorizeChunkRequest(sharing, { peerId: 'peer-b', shareId: 'share-deck-1' })
    expect(verdict.allowed).toBe(false)
    if (verdict.allowed) return
    expect(verdict.reason).toBe('out_of_scope')
    expect(verdict.message).toContain('peer mismatch')
  })
})

describe('filtering what is sent (rule 1)', () => {
  it('sends only the records the peer was given', () => {
    const records = [
      { id: 'a', shareId: 'share-deck-1' },
      { id: 'b', shareId: 'share-other' },
      { id: 'c', workspaceId: 'ws-1' },
      { id: 'd', workspaceId: 'ws-2' },
      { id: 'e' },
    ]
    expect(recordsInScope(sharing, records).map((record) => record.id)).toEqual(['a', 'c'])
  })

  it('stops sending content once a share is removed (rule 2)', () => {
    const narrowed: PeerScope = { peerId: 'peer-a', workspaces: ['ws-1'], shares: [] }
    expect(recordsInScope(narrowed, [{ shareId: 'share-deck-1' }])).toEqual([])
  })
})
