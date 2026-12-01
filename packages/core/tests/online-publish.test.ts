/**
 * Signed publish and device attribution (spec 07.03 MKT-200): what the signature covers, the
 * freshness window, one use per nonce, and only the signing key changing its own item.
 */
import { describe, expect, it } from 'vitest'
import {
  acceptNonce,
  canonicalRequest,
  digestMatches,
  isFresh,
  mayChangeItem,
  PUBLISH_REFUSED,
  receipt,
  refusalMessage,
  SIGNATURE_WINDOW_MS,
} from '../src/online/publish'

const request = {
  method: 'post',
  path: '/library/publish',
  bodyHash: 'sha256:abc',
  timestamp: 1_700_000_000_000,
  nonce: 'n-1',
}

describe('the canonical request (MKT-200 rule 1)', () => {
  it('covers method, path, body digest, timestamp and nonce in order', () => {
    expect(canonicalRequest(request)).toBe('POST\n/library/publish\nsha256:abc\n1700000000000\nn-1')
  })

  it('changes when any covered field changes', () => {
    const other = canonicalRequest({ ...request, nonce: 'n-2' })
    expect(other).not.toBe(canonicalRequest(request))
  })
})

describe('freshness and replay (MKT-200 rule 1)', () => {
  const now = request.timestamp + 60_000

  it('accepts a request inside the five minute window', () => {
    expect(isFresh(request.timestamp, now)).toBe(true)
    expect(isFresh(now - SIGNATURE_WINDOW_MS, now)).toBe(true)
  })

  it('refuses a stale request and one dated in the future', () => {
    expect(isFresh(now - SIGNATURE_WINDOW_MS - 1, now)).toBe(false)
    expect(isFresh(now + SIGNATURE_WINDOW_MS + 1, now)).toBe(false)
  })

  it('lets a nonce be used once', () => {
    const seen = new Set<string>()
    expect(acceptNonce(seen, 'n-1')).toBe(true)
    expect(acceptNonce(seen, 'n-1')).toBe(false)
    expect(acceptNonce(seen, '')).toBe(false)
  })
})

describe('who may change an item (MKT-200 rules 3, 4)', () => {
  const author = { keyId: 'key-a', displayName: 'Ahmed' }

  it('lets the signing key update and unpublish its own item', () => {
    expect(mayChangeItem({ action: 'update', author, signingKeyId: 'key-a' })).toBe(true)
    expect(mayChangeItem({ action: 'unpublish', author, signingKeyId: 'key-a' })).toBe(true)
  })

  it('refuses another key', () => {
    expect(mayChangeItem({ action: 'update', author, signingKeyId: 'key-b' })).toBe(false)
  })

  it('refuses a revoked key for publishing but leaves the admin path open', () => {
    const revoked = { ...author, revoked: true }
    expect(mayChangeItem({ action: 'publish', author: revoked, signingKeyId: 'key-a' })).toBe(false)
    expect(mayChangeItem({ action: 'takedown', author: revoked, signingKeyId: 'key-m' })).toBe(true)
  })
})

describe('digest, refusal and receipt (MKT-200 rules 5 to 7)', () => {
  it('compares the stored body digest with the incoming one', () => {
    expect(digestMatches('sha256:abc', 'sha256:abc')).toBe(true)
    expect(digestMatches('sha256:abc', 'sha256:def')).toBe(false)
    expect(digestMatches(null, 'sha256:abc')).toBe(false)
  })

  it('answers every cause with the same sentence', () => {
    for (const cause of ['stale', 'replayed', 'bad_signature', 'wrong_key'] as const) {
      expect(refusalMessage(cause)).toBe(PUBLISH_REFUSED)
    }
  })

  it('returns the item id and version a person can quote', () => {
    expect(receipt('item-1', 3, 'sha256:abc')).toEqual({
      itemId: 'item-1',
      version: 3,
      bodyHash: 'sha256:abc',
    })
  })
})
