/**
 * A stored calendar subscription appears whatever its `lastImportedAt` is.
 *
 * `narrowSubscription` read `lastImportedAt` into a variable that could be null and then rejected
 * the whole row on null - so a subscription stored with `lastImportedAt: null` (or with a value of
 * the wrong type) vanished from the list. The reader saw no feed where they had one, and nothing
 * said why: the same defect as a failed read rendered as empty, arriving through a stored shape.
 *
 * `lastImportedAt` is informational - when the feed last answered - so it must never decide whether
 * the row is usable. The required fields still do.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { loadSubscriptions, saveSubscriptions } from '@/lib/calendar-feeds'

const KEY = 'lh-calendar-subscriptions'

function store(record: Record<string, unknown>): void {
  window.localStorage.setItem(KEY, JSON.stringify([record]))
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('a stored subscription', () => {
  it('is kept when lastImportedAt is null', () => {
    store({
      id: 'sub-1',
      name: 'جدول المقرر',
      url: 'https://example.test/feed.ics',
      lastImportedAt: null,
    })

    const subs = loadSubscriptions()
    expect(subs).toHaveLength(1)
    expect(subs[0]!.id).toBe('sub-1')
    // No last import to show, so the field is absent rather than null.
    expect(subs[0]!.lastImportedAt).toBeUndefined()
  })

  it('is kept when lastImportedAt holds something unusable', () => {
    store({ id: 'sub-2', name: 'Lab', url: 'https://example.test/lab.ics', lastImportedAt: 42 })

    const subs = loadSubscriptions()
    expect(subs).toHaveLength(1)
    expect(subs[0]!.lastImportedAt).toBeUndefined()
  })

  it('keeps the timestamp when it has one', () => {
    store({
      id: 'sub-3',
      name: 'Lab',
      url: 'https://example.test/lab.ics',
      lastImportedAt: '2026-12-05T09:00:00.000Z',
    })

    expect(loadSubscriptions()[0]!.lastImportedAt).toBe('2026-12-05T09:00:00.000Z')
  })

  it('is still dropped when a required field is missing', () => {
    store({ id: 'sub-4', name: 'No url', lastImportedAt: null })
    expect(loadSubscriptions()).toHaveLength(0)
  })

  it('survives a round trip through saveSubscriptions', () => {
    saveSubscriptions([
      {
        id: 'sub-5',
        name: 'Lab',
        url: 'https://example.test/lab.ics',
        kind: 'ical',
        color: 'teal',
        visible: true,
      },
    ])
    expect(loadSubscriptions()).toHaveLength(1)
  })
})
