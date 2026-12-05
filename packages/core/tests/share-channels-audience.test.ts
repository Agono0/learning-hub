/**
 * Reach without a roster (spec 10.109, WDN-002): the publisher gets a number,
 * never a list, and a subscriber id can never be a handle by accident.
 */
import { describe, expect, it } from 'vitest'
import {
  isSubscriberIdFormat,
  MAX_SUBSCRIBER_ID_LENGTH,
  SUBSCRIBER_HEADER,
  takedownAudience,
} from '../src/share-channels/audience'

describe('the subscriber id a host counts', () => {
  it('accepts a generated opaque id', () => {
    expect(isSubscriberIdFormat('8f14e45fceea167a5a36dedd4bea2543')).toBe(true)
    expect(isSubscriberIdFormat('a1b2-c3d4_e5f6-7890')).toBe(true)
  })

  it('refuses anything that could name a person', () => {
    expect(isSubscriberIdFormat('someone@example.com')).toBe(false)
    expect(isSubscriberIdFormat('@heron')).toBe(false)
    expect(isSubscriberIdFormat('heron')).toBe(false)
    expect(isSubscriberIdFormat('')).toBe(false)
    expect(isSubscriberIdFormat(null)).toBe(false)
    expect(isSubscriberIdFormat(undefined)).toBe(false)
  })

  it('bounds the length it will store', () => {
    expect(isSubscriberIdFormat('a'.repeat(MAX_SUBSCRIBER_ID_LENGTH))).toBe(true)
    expect(isSubscriberIdFormat('a'.repeat(MAX_SUBSCRIBER_ID_LENGTH + 1))).toBe(false)
    expect(isSubscriberIdFormat('a'.repeat(15))).toBe(false)
  })

  it('names its own header', () => {
    expect(SUBSCRIBER_HEADER).toBe('x-lh-subscriber')
  })
})

describe('the audience line', () => {
  it('is a whole number and never negative', () => {
    expect(takedownAudience(12, '2026-02-01T00:00:00Z').subscriberCount).toBe(12)
    expect(takedownAudience(-3, '2026-02-01T00:00:00Z').subscriberCount).toBe(0)
    expect(takedownAudience(2.7, '2026-02-01T00:00:00Z').subscriberCount).toBe(2)
    expect(takedownAudience(Number.NaN, '2026-02-01T00:00:00Z').subscriberCount).toBe(0)
  })

  it('carries the moment it was read', () => {
    expect(takedownAudience(3, '2026-02-01T00:00:00Z').asOf).toBe('2026-02-01T00:00:00Z')
  })
})
