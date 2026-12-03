/** Spec 26 LSYN-030 rules 1 to 4: held events, dedupe, display order, nothing dropped. */
import { describe, expect, it } from 'vitest'
import {
  HeldEventQueue,
  orderEventsForDisplay,
  splitByAvailability,
  type SyncHistoryEvent,
} from '../src/local-sync/held-events'

const ev = (id: string, itemId: string, hlc: number): SyncHistoryEvent => ({ id, itemId, hlc })

describe('display order (rule 2)', () => {
  it('orders by HLC and breaks ties on the event id', () => {
    const ordered = orderEventsForDisplay([ev('b', 'i', 10), ev('a', 'i', 10), ev('c', 'i', 5)])
    expect(ordered.map((event) => event.id)).toEqual(['c', 'a', 'b'])
  })
})

describe('the held queue (rule 3)', () => {
  it('holds an event for a missing item and releases it when the item arrives', () => {
    const queue = new HeldEventQueue()
    expect(queue.hold(ev('e1', 'item-1', 10))).toBe(true)
    expect(queue.size).toBe(1)
    expect(queue.heldItemIds()).toEqual(['item-1'])
    expect(queue.drain([])).toEqual([])
    expect(queue.size).toBe(1)
    expect(queue.drain(['item-1']).map((event) => event.id)).toEqual(['e1'])
    expect(queue.size).toBe(0)
  })

  it('releases a batch in display order, whatever order it was held in', () => {
    const queue = new HeldEventQueue([ev('e3', 'item-1', 30), ev('e1', 'item-1', 10)])
    expect(queue.drain(['item-1']).map((event) => event.id)).toEqual(['e1', 'e3'])
  })

  it('keeps events for other items held when only one item arrives', () => {
    const queue = new HeldEventQueue([ev('e1', 'item-1', 10), ev('e2', 'item-2', 20)])
    expect(queue.drain(['item-1']).map((event) => event.id)).toEqual(['e1'])
    expect(queue.heldItemIds()).toEqual(['item-2'])
    expect(queue.pendingFor('item-2').map((event) => event.id)).toEqual(['e2'])
  })

  it('never drops an event: a drained item keeps nothing behind, an absent one keeps everything', () => {
    const queue = new HeldEventQueue([ev('e1', 'item-1', 1), ev('e2', 'item-2', 2)])
    queue.drain(['item-1'])
    expect(queue.size).toBe(1)
    expect(queue.pending()).toEqual([ev('e2', 'item-2', 2)])
  })
})

describe('idempotency (rule 1)', () => {
  it('ignores a repeated event id, so re-syncing adds nothing', () => {
    const queue = new HeldEventQueue()
    expect(queue.hold(ev('e1', 'item-1', 10))).toBe(true)
    expect(queue.hold(ev('e1', 'item-1', 10))).toBe(false)
    expect(queue.size).toBe(1)
    queue.drain(['item-1'])
    expect(queue.hold(ev('e1', 'item-1', 10))).toBe(false)
    expect(queue.size).toBe(0)
  })
})

describe('splitting a received batch (rule 3)', () => {
  it('applies what it has and holds the rest, both in display order', () => {
    const { apply, hold } = splitByAvailability(
      [ev('e2', 'missing', 20), ev('e1', 'here', 10), ev('e3', 'here', 30)],
      ['here'],
    )
    expect(apply.map((event) => event.id)).toEqual(['e1', 'e3'])
    expect(hold.map((event) => event.id)).toEqual(['e2'])
  })
})
