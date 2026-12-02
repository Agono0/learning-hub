import { describe, expect, it } from 'vitest'
import {
  UNSUBSCRIBE_OUTCOMES,
  UNSUBSCRIBE_UNDO_SECONDS,
  belongsToChannel,
  cardsToRemove,
  channelSourcePrefix,
  endSubscription,
  endedStateLine,
  isSubscriptionEnded,
  keptCardProvenance,
  leaverReach,
  shouldSyncSubscription,
  undoWindowOpen,
  unsubscribeConfirm,
} from '../src/share-channels/unsubscribe'

const facts = { deckName: 'Shared Physics Deck', cardCount: 12, reviewCount: 340 }

describe('10.70 the confirm names what the learner is choosing', () => {
  it('states the deck, the card count, the review count and both outcomes', () => {
    const confirm = unsubscribeConfirm(facts)
    expect(confirm.intro).toContain('Shared Physics Deck')
    expect(confirm.intro).toContain('12')
    expect(confirm.intro).toContain('340')
    expect(confirm.keepLabel).toMatch(/keep/i)
    expect(confirm.removeLabel).toMatch(/remove/i)
    // The one thing the confirm exists to prevent: "unsubscribe" reading as harmless.
    expect(confirm.historyNote).toMatch(/review history stays/i)
  })

  it('translates the confirm with the counts, in Arabic', () => {
    const confirm = unsubscribeConfirm(facts, 'ar')
    expect(confirm.intro).toContain('Shared Physics Deck')
    expect(confirm.intro).toContain('12')
    expect(confirm.historyNote.length).toBeGreaterThan(10)
  })

  it('has exactly the two outcomes the spec names', () => {
    expect([...UNSUBSCRIBE_OUTCOMES]).toEqual(['keep', 'remove'])
  })
})

describe('10.70 the end is recorded, not erased', () => {
  it('records the time and the chosen outcome', () => {
    const end = endSubscription({ channelId: 'ch-1' }, 'remove', '2026-05-01T10:00:00.000Z')
    expect(end).toEqual({ endedAt: '2026-05-01T10:00:00.000Z', endOutcome: 'remove' })
  })

  it('is idempotent: a retry cannot rewrite when the learner acted or what they chose', () => {
    const first = endSubscription({ channelId: 'ch-1' }, 'keep', '2026-05-01T10:00:00.000Z')
    const retry = endSubscription(
      { channelId: 'ch-1', ...first },
      'remove',
      '2026-05-02T10:00:00.000Z',
    )
    expect(retry).toEqual(first)
  })

  it('one predicate decides a subscription is over', () => {
    expect(isSubscriptionEnded({ channelId: 'ch-1', endedAt: null })).toBe(false)
    expect(isSubscriptionEnded({ channelId: 'ch-1', endedAt: '' })).toBe(false)
    expect(isSubscriptionEnded({ channelId: 'ch-1', endedAt: '2026-05-01T10:00:00.000Z' })).toBe(
      true,
    )
    expect(shouldSyncSubscription({ channelId: 'ch-1', endedAt: null })).toBe(true)
    expect(shouldSyncSubscription({ channelId: 'ch-1', endedAt: '2026-05-01T10:00:00.000Z' })).toBe(
      false,
    )
    expect(shouldSyncSubscription(null)).toBe(true)
  })

  it('says the ended state in the learner words, per outcome', () => {
    expect(endedStateLine('keep')).toMatch(/kept/i)
    expect(endedStateLine('remove')).toMatch(/removed/i)
    expect(endedStateLine(null)).toMatch(/no longer following/i)
  })
})

describe('10.70 removal is bounded by sourceKey, never by deck', () => {
  it('builds the one prefix an import writes', () => {
    expect(channelSourcePrefix('ch-phys')).toBe('channel:ch-phys/')
    expect(belongsToChannel('channel:ch-phys/i1', 'ch-phys')).toBe(true)
    expect(belongsToChannel('channel:ch-other/i1', 'ch-phys')).toBe(false)
    expect(belongsToChannel('manual:mine', 'ch-phys')).toBe(false)
    expect(belongsToChannel(null, 'ch-phys')).toBe(false)
  })

  it('takes the channel cards and leaves the cards the learner made in the same deck', () => {
    const deck = [
      { id: 1, sourceKey: 'channel:ch-phys/i1' },
      { id: 2, sourceKey: 'channel:ch-phys/i2' },
      { id: 3, sourceKey: null }, // the learner's own card, in the same deck
      { id: 4, sourceKey: 'channel:ch-other/i1' }, // another subscription
    ]
    expect(cardsToRemove(deck, 'ch-phys')).toEqual([1, 2])
  })
})

describe('10.70 the undo window', () => {
  it('is open inside its seconds and closed after them', () => {
    const endedAt = '2026-05-01T10:00:00.000Z'
    expect(undoWindowOpen(endedAt, '2026-05-01T10:00:10.000Z')).toBe(true)
    expect(undoWindowOpen(endedAt, `2026-05-01T10:00:${UNSUBSCRIBE_UNDO_SECONDS}.000Z`)).toBe(true)
    expect(undoWindowOpen(endedAt, `2026-05-01T10:00:${UNSUBSCRIBE_UNDO_SECONDS + 1}.000Z`)).toBe(
      false,
    )
    expect(undoWindowOpen(null, '2026-05-01T10:00:10.000Z')).toBe(false)
  })
})

describe('10.70 provenance stays true after the link ends', () => {
  it('says imported from X, followed until the date', () => {
    const line = keptCardProvenance('Shared Physics Deck', '2026-05-01T10:00:00.000Z')
    expect(line).toContain('Shared Physics Deck')
    expect(line).toContain('2026-05-01')
    expect(line).toMatch(/followed until/i)
  })
})

describe('10.70 the publisher never learns who left', () => {
  it('reports counts and has no field for a person', () => {
    const reach = leaverReach([
      { endedAt: '2026-05-01T10:00:00.000Z', endOutcome: 'keep' },
      { endedAt: '2026-05-02T10:00:00.000Z', endOutcome: 'remove' },
      { endedAt: null, endOutcome: null },
    ])
    expect(reach).toEqual({ endedCount: 2, keptCount: 1, removedCount: 1 })
    // The privacy property is the shape: there is nothing here to put a subscriber in.
    expect(Object.keys(reach).sort()).toEqual(['endedCount', 'keptCount', 'removedCount'])
  })
})
