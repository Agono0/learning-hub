import { en as copyCatalog1 } from '../src/i18n/catalogs/lanes/bil-documents'
import { describe, expect, it } from 'vitest'
import {
  MAX_QUEUE_ITEMS,
  READING_REASONS,
  addToQueue,
  clearReason,
  dedupeQueue,
  isReadingReason,
  markRead,
  nextUnread,
  normalizeReason,
  queueKey,
  queueState,
  reasonCounts,
  reasonLabelKey,
  reasonRank,
  removeFromQueue,
  setReason,
  sortReadingQueue,
  type ReadingQueueItem,
} from '@learning-hub/core/reading/inbox'

const item = (id: number, over: Partial<ReadingQueueItem> = {}): ReadingQueueItem => ({
  id,
  title: `Item ${id}`,
  url: `https://example.com/${id}`,
  sourceId: null,
  reason: null,
  addedAt: `2026-12-0${(id % 9) + 1}T00:00:00.000Z`,
  readAt: null,
  ...over,
})

describe('the four reasons (RWF-009 rule 1)', () => {
  it('offers exactly this week, reference, course and fun', () => {
    expect([...READING_REASONS]).toEqual(['this_week', 'reference', 'course', 'fun'])
  })

  it('recognizes the four and nothing else', () => {
    expect(isReadingReason('course')).toBe(true)
    expect(isReadingReason('later')).toBe(false)
    expect(isReadingReason(null)).toBe(false)
  })

  it('turns an unknown reason into no reason rather than losing the item', () => {
    expect(normalizeReason('later')).toBeNull()
    expect(normalizeReason('')).toBeNull()
    expect(normalizeReason(undefined)).toBeNull()
    expect(normalizeReason('fun')).toBe('fun')
  })

  it('labels every reason and the empty one', () => {
    for (const reason of READING_REASONS) {
      expect(reasonLabelKey(reason)).toBe(`l18.inbox.reason.${reason}`)
    }
    expect(reasonLabelKey(null)).toBe('l18.inbox.reason.none')
  })
})

describe('sorting (rules 1 and 3)', () => {
  it('groups by reason in the order the four are declared', () => {
    const sorted = sortReadingQueue([
      item(1, { reason: 'fun' }),
      item(2, { reason: null }),
      item(3, { reason: 'this_week' }),
      item(4, { reason: 'course' }),
      item(5, { reason: 'reference' }),
    ])
    expect(sorted.map((row) => row.reason)).toEqual([
      'this_week',
      'reference',
      'course',
      'fun',
      null,
    ])
  })

  it('puts an item with no reason last', () => {
    const sorted = sortReadingQueue([item(1), item(2, { reason: 'fun' })])
    expect(sorted[0]!.reason).toBe('fun')
    expect(sorted[1]!.reason).toBeNull()
  })

  it('keeps the oldest save first inside a group', () => {
    const sorted = sortReadingQueue([
      item(1, { reason: 'course', addedAt: '2026-12-02T00:00:00.000Z' }),
      item(2, { reason: 'course', addedAt: '2026-12-01T00:00:00.000Z' }),
    ])
    expect(sorted.map((row) => row.id)).toEqual([2, 1])
  })

  it('ranks an unknown reason with the empty one', () => {
    expect(reasonRank(null)).toBe(READING_REASONS.length)
    expect(reasonRank('this_week')).toBe(0)
  })
})

describe('counts (rule 4)', () => {
  it('counts per reason, plus the total and the unread', () => {
    const counts = reasonCounts([
      item(1, { reason: 'this_week' }),
      item(2, { reason: 'this_week', readAt: '2026-12-02T00:00:00.000Z' }),
      item(3),
    ])
    expect(counts.byReason.this_week).toBe(2)
    expect(counts.byReason.course).toBe(0)
    expect(counts.none).toBe(1)
    expect(counts.total).toBe(3)
    expect(counts.unread).toBe(2)
  })
})

describe('clearing a reason (rule 5)', () => {
  it('keeps the item and only drops its group', () => {
    const cleared = clearReason(item(1, { reason: 'reference' }))
    expect(cleared.reason).toBeNull()
    expect(cleared.id).toBe(1)
  })

  it('can set a reason again', () => {
    expect(setReason(item(1), 'fun').reason).toBe('fun')
    expect(setReason(item(1, { reason: 'fun' }), 'later' as never).reason).toBeNull()
  })
})

describe('saving the same thing twice', () => {
  it('keys a link by its address, a source by its id, and the rest by title', () => {
    expect(queueKey({ url: 'https://a.example/x', title: 'A' })).toBe('url:https://a.example/x')
    expect(queueKey({ url: null, sourceId: 7, title: 'A' })).toBe('source:7')
    expect(queueKey({ url: null, sourceId: null, title: '  Notes  ' })).toBe('title:notes')
  })

  it('does not save a second row for the same link', () => {
    const first = addToQueue([], { title: 'A', url: 'https://a.example/x', reason: 'course' })
    const second = addToQueue(first.queue, { title: 'A again', url: 'https://a.example/x' })
    expect(first.queue).toHaveLength(1)
    expect(second.duplicate).toBe(true)
    expect(second.queue).toHaveLength(1)
  })

  it('fills an empty reason when the same link is saved again with one', () => {
    const first = addToQueue([], { title: 'A', url: 'https://a.example/x' })
    const second = addToQueue(first.queue, {
      title: 'A',
      url: 'https://a.example/x',
      reason: 'this_week',
    })
    expect(second.duplicate).toBe(true)
    expect(second.item?.reason).toBe('this_week')
  })

  it('refuses to grow past the cap instead of dropping the oldest', () => {
    const full = addToQueue([], { title: 'A', url: 'https://a.example/1' }, { cap: 1 })
    const next = addToQueue(
      full.queue,
      { title: copyCatalog1['billing.usage.unit.B'], url: 'https://b.example/2' },
      { cap: 1 },
    )
    expect(next.full).toBe(true)
    expect(next.item).toBeNull()
    expect(next.queue).toHaveLength(1)
  })

  it('dedupes a list by the same key', () => {
    const rows = [
      item(1, { url: 'https://a.example/x' }),
      item(2, { url: 'https://a.example/x' }),
      item(3, { url: 'https://b.example/y' }),
    ]
    expect(dedupeQueue(rows).map((row) => row.id)).toEqual([1, 3])
  })

  it('keeps the cap a sane number', () => {
    expect(MAX_QUEUE_ITEMS).toBeGreaterThan(0)
  })
})

describe('reading and removing', () => {
  it('marks an item read without deleting it', () => {
    const rows = markRead([item(1)], 1, new Date('2026-12-05T10:00:00.000Z'))
    expect(rows[0]!.readAt).toBe('2026-12-05T10:00:00.000Z')
    expect(rows).toHaveLength(1)
  })

  it('removes only the item asked for', () => {
    expect(removeFromQueue([item(1), item(2)], 1).map((row) => row.id)).toEqual([2])
    expect(removeFromQueue([item(1)], 99)).toHaveLength(1)
  })

  it('continues with the first unread item in queue order', () => {
    const rows = [
      item(1, { reason: 'fun' }),
      item(2, { reason: 'this_week' }),
      item(3, { reason: 'this_week', readAt: '2026-12-02T00:00:00.000Z' }),
    ]
    expect(nextUnread(rows)?.id).toBe(2)
    expect(nextUnread([item(1, { readAt: '2026-12-02T00:00:00.000Z' })])).toBeNull()
  })

  it('tells an empty queue from one where everything was read', () => {
    expect(queueState([])).toBe('empty')
    expect(queueState([item(1, { readAt: '2026-12-02T00:00:00.000Z' })])).toBe('read')
    expect(queueState([item(1)])).toBe('waiting')
  })
})
