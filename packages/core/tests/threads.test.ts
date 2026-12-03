import { describe, expect, it } from 'vitest'
import {
  isResolved,
  onReply,
  openThread,
  openThreadCount,
  reopenThread,
  resolveThread,
  visibleThreads,
} from '../src/reading/threads'

const AT = '2026-12-01T10:00:00.000Z'

describe('resolve and reopen (ARV-006)', () => {
  it('any participant can resolve, and the resolver is kept', () => {
    const resolved = resolveThread(openThread('ann-1'), 'person-b', AT)
    expect(resolved.next).toEqual({ annotationId: 'ann-1', resolvedAt: AT, resolvedBy: 'person-b' })
    expect(isResolved(resolved.next)).toBe(true)
  })

  it('a new reply reopens the thread', () => {
    const resolved = resolveThread(openThread('ann-1'), 'person-b', AT).next
    expect(onReply(resolved).next).toEqual(openThread('ann-1'))
  })

  it('resolving twice changes nothing, and resolve is undoable for the session', () => {
    const first = resolveThread(openThread('ann-1'), 'person-b', AT)
    const again = resolveThread(first.next, 'person-c', '2026-12-02T10:00:00.000Z')
    expect(again.next).toEqual(first.next)
    expect(first.undo).toEqual(openThread('ann-1'))
    expect(reopenThread(first.next).next).toEqual(openThread('ann-1'))
  })

  it('resolved threads are hidden by default and shown by the filter', () => {
    const open = openThread('a')
    const closed = resolveThread(openThread('b'), 'p', AT).next
    expect(visibleThreads([open, closed]).map((t) => t.annotationId)).toEqual(['a'])
    expect(visibleThreads([open, closed], { showResolved: true })).toHaveLength(2)
  })

  it('the header counts the open threads', () => {
    const states = [openThread('a'), resolveThread(openThread('b'), 'p', AT).next, openThread('c')]
    expect(openThreadCount(states)).toBe(2)
    expect(openThreadCount([])).toBe(0)
  })
})
