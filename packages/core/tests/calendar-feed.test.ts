/**
 * Subscribable calendar feed addresses (spec 10.54): an unguessable address, stored only as a hash,
 * that can be revoked and rotated, and that carries the scopes its owner ticked.
 */
import { describe, expect, it } from 'vitest'
import {
  FEED_ROBOTS,
  FEED_TOKEN_LENGTH,
  defaultFeedScopes,
  feedAddress,
  feedIncludes,
  feedTokenHash,
  isValidFeedToken,
  newFeedToken,
  normalizeFeedScopes,
  planCreateFeed,
  planRevokeFeed,
  planRotateFeed,
  type FeedTokenRecord,
} from '../src/calendar-feed'

const NOW = 1_760_000_000_000

function record(over: Partial<FeedTokenRecord> = {}): FeedTokenRecord {
  return {
    id: 'feed-1',
    label: 'My phone',
    scopes: ['exams'],
    createdAt: NOW,
    lastUsedAt: null,
    revokedAt: null,
    rotatedFromHash: null,
    token: null,
    ...over,
  }
}

describe('the address itself', () => {
  it('is 26 Crockford characters and passes its own check', () => {
    const token = newFeedToken()
    expect(token).toHaveLength(FEED_TOKEN_LENGTH)
    expect(token).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/)
    expect(isValidFeedToken(token)).toBe(true)
  })

  it('comes from the platform random source, not Math.random', () => {
    const asked: number[] = []
    const token = newFeedToken((n) => {
      asked.push(n)
      return new Uint8Array(n).fill(7)
    })
    expect(asked).toEqual([48])
    expect(token).toBe('7'.repeat(FEED_TOKEN_LENGTH))
  })

  it('redraws a byte that would bias the alphabet instead of using it', () => {
    // 224 is the first rejected byte (224 = 32 x 7), so it contributes no character at all.
    const draw = (n: number) => {
      const bytes = new Uint8Array(n).fill(0)
      bytes[0] = 224
      return bytes
    }
    expect(newFeedToken(draw)).toBe('0'.repeat(FEED_TOKEN_LENGTH))
  })

  it('does not repeat, because 130 bits is not a counter', () => {
    const tokens = new Set(Array.from({ length: 200 }, () => newFeedToken()))
    expect(tokens.size).toBe(200)
  })

  it('refuses anything that is not exactly the address shape', () => {
    for (const bad of ['', 'short', 'O'.repeat(26), '0'.repeat(25), '0'.repeat(27), null, 42]) {
      expect(isValidFeedToken(bad)).toBe(false)
    }
  })

  it('is stored as a sha256 that is never the address and never repeats', () => {
    const a = newFeedToken()
    const b = newFeedToken()
    expect(feedTokenHash(a)).toMatch(/^[0-9a-f]{64}$/)
    expect(feedTokenHash(a)).not.toBe(a)
    expect(feedTokenHash(a)).not.toBe(feedTokenHash(b))
    expect(feedTokenHash(a)).toBe(feedTokenHash(a))
  })

  it('is subscribed to at a path the calendar app can paste', () => {
    expect(feedAddress('ABC')).toBe('/api/calendar.ics/ABC')
  })

  it('never asks to be indexed', () => {
    expect(FEED_ROBOTS).toContain('noindex')
  })
})

describe('what a feed may show', () => {
  it('carries exams only when the owner made no choice', () => {
    expect(defaultFeedScopes()).toEqual(['exams'])
    expect(normalizeFeedScopes(undefined)).toEqual(['exams'])
    expect(normalizeFeedScopes([])).toEqual(['exams'])
  })

  it('keeps known parts in a stable order and drops the rest', () => {
    expect(normalizeFeedScopes(['due', 'plan', 'exams'])).toEqual(['exams', 'plan', 'due'])
    expect(normalizeFeedScopes(['exams', 'exams'])).toEqual(['exams'])
    expect(normalizeFeedScopes(['everything', 7, null])).toEqual(['exams'])
  })

  it('answers per part', () => {
    const planOnly = record({ scopes: ['plan'] })
    expect(feedIncludes(planOnly, 'plan')).toBe(true)
    expect(feedIncludes(planOnly, 'exams')).toBe(false)
  })
})

describe('making, rotating and stopping a feed', () => {
  it('makes one with the address in the record it returns', () => {
    const plan = planCreateFeed({ id: 'f1', label: 'My phone', token: 'T', now: NOW })
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    expect(plan.record.token).toBe('T')
    expect(plan.record.revokedAt).toBeNull()
    expect(plan.record.scopes).toEqual(['exams'])
  })

  it('caps a label nobody would read past', () => {
    const plan = planCreateFeed({ id: 'f1', label: 'x'.repeat(400), token: 'T', now: NOW })
    expect(plan.ok && plan.record.label.length).toBe(120)
  })

  it('replaces the address in place and keeps the feed', () => {
    const plan = planRotateFeed({ record: record({ id: 'f1' }), token: 'NEW', now: NOW })
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    expect(plan.record.id).toBe('f1')
    expect(plan.record.token).toBe('NEW')
    expect(plan.record.revokedAt).toBeNull()
  })

  it('refuses to rotate a feed that is gone or already stopped', () => {
    expect(planRotateFeed({ record: null, token: 'NEW', now: NOW }).ok).toBe(false)
    expect(
      planRotateFeed({ record: record({ revokedAt: NOW - 1 }), token: 'NEW', now: NOW }).ok,
    ).toBe(false)
  })

  it('stops an address at once and keeps the row as history', () => {
    const plan = planRevokeFeed({ record: record({ token: null }), now: NOW })
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    expect(plan.record.revokedAt).toBe(NOW)
    expect(plan.record.token).toBeNull()
  })

  it('stopping twice changes nothing', () => {
    const once = planRevokeFeed({ record: record(), now: NOW })
    if (!once.ok) throw new Error('expected a record')
    const twice = planRevokeFeed({ record: once.record, now: NOW + 5_000 })
    expect(twice.ok && twice.record.revokedAt).toBe(NOW)
  })
})
