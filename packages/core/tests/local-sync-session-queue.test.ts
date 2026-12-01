/** Spec 26 LSYN-050 and LSYN-052: concurrency cap, same-pair dedupe, fair ordering, cooldowns. */
import { describe, expect, it } from 'vitest'
import {
  FAILED_PEER_COOLDOWN_MS,
  MAX_CONCURRENT_SESSIONS,
  SessionQueue,
  type SessionRequest,
} from '../src/local-sync/session-queue'

const t0 = Date.parse('2026-12-01T22:00:00Z')

const request = (peerId: string, overrides: Partial<SessionRequest> = {}): SessionRequest => ({
  peerId,
  queueClass: 'on_meeting',
  direction: 'incoming',
  requestedAt: t0,
  lastSuccessAt: t0 - 1_000,
  ...overrides,
})

describe('the concurrency cap (LSYN-050 rules 1 and 3)', () => {
  it('runs at most two sessions and queues the rest with positions', () => {
    const queue = new SessionQueue()
    queue.enqueue(request('a'), t0)
    queue.enqueue(request('b'), t0)
    queue.enqueue(request('c'), t0)
    expect(queue.next(t0)?.peerId).toBe('a')
    expect(queue.next(t0)?.peerId).toBe('b')
    expect(queue.next(t0)).toBeNull()
    expect(queue.running()).toEqual(['a', 'b'])
    expect(queue.positionOf('c')).toBe(1)
    expect(MAX_CONCURRENT_SESSIONS).toBe(2)
  })

  it('counts incoming and outgoing equally', () => {
    const queue = new SessionQueue()
    queue.enqueue(request('in', { direction: 'incoming' }), t0)
    queue.enqueue(request('out', { direction: 'outgoing' }), t0)
    queue.next(t0)
    queue.next(t0)
    expect(queue.running()).toEqual(['in', 'out'])
  })
})

describe('one session per pair (LSYN-050 rule 2)', () => {
  it('joins the running session instead of adding a second', () => {
    const queue = new SessionQueue()
    queue.enqueue(request('a'), t0)
    queue.next(t0)
    expect(queue.enqueue(request('a', { queueClass: 'manual' }), t0 + 1)).toEqual({
      queued: true,
      position: 0,
      joinedRunning: true,
    })
    expect(queue.waitingPeers()).toEqual([])
  })

  it('keeps one queue entry for a peer already waiting, taking the stronger class', () => {
    const queue = new SessionQueue()
    queue.enqueue(request('a'), t0)
    queue.enqueue(request('b'), t0)
    queue.enqueue(request('a', { queueClass: 'manual' }), t0 + 1)
    expect(queue.waitingPeers().map((entry) => entry.peerId)).toEqual(['a', 'b'])
    expect(queue.waitingPeers()[0]?.queueClass).toBe('manual')
  })
})

describe('fair ordering (LSYN-052 rules 1 and 2)', () => {
  it('puts manual first, then on-meeting, then scheduled', () => {
    const queue = new SessionQueue()
    queue.enqueue(request('sched', { queueClass: 'scheduled' }), t0)
    queue.enqueue(request('meet', { queueClass: 'on_meeting' }), t0)
    queue.enqueue(request('manual', { queueClass: 'manual' }), t0)
    expect(queue.waitingPeers().map((entry) => entry.peerId)).toEqual(['manual', 'meet', 'sched'])
  })

  it('orders inside a class by the oldest last successful sync', () => {
    const queue = new SessionQueue()
    queue.enqueue(request('recent', { lastSuccessAt: t0 - 1_000 }), t0)
    queue.enqueue(request('never', { lastSuccessAt: null }), t0)
    queue.enqueue(request('old', { lastSuccessAt: t0 - 100_000 }), t0)
    expect(queue.waitingPeers().map((entry) => entry.peerId)).toEqual(['never', 'old', 'recent'])
  })
})

describe('cooldowns (LSYN-052 rule 3)', () => {
  it('keeps a failed peer out of the queue until the cooldown ends', () => {
    const queue = new SessionQueue()
    queue.enqueue(request('flaky'), t0)
    queue.next(t0)
    queue.fail('flaky', t0)
    const refused = queue.enqueue(request('flaky'), t0 + 1_000)
    expect(refused).toEqual({
      queued: false,
      reason: 'cooldown',
      retryAfterMs: FAILED_PEER_COOLDOWN_MS - 1_000,
    })
    expect(queue.enqueue(request('flaky'), t0 + FAILED_PEER_COOLDOWN_MS).queued).toBe(true)
  })

  it('lets other peers run while one is cooling down', () => {
    const queue = new SessionQueue()
    queue.enqueue(request('flaky'), t0)
    queue.next(t0)
    queue.fail('flaky', t0)
    queue.enqueue(request('steady'), t0 + 1)
    expect(queue.next(t0 + 2)?.peerId).toBe('steady')
  })
})

describe('priority never preempts (LSYN-052 rule 4)', () => {
  it('does not replace a running session with a higher-priority request', () => {
    const queue = new SessionQueue()
    queue.enqueue(request('running', { queueClass: 'scheduled' }), t0)
    queue.next(t0)
    queue.enqueue(request('urgent', { queueClass: 'manual' }), t0 + 1)
    queue.enqueue(request('second', { queueClass: 'scheduled' }), t0 + 1)
    expect(queue.next(t0 + 2)?.peerId).toBe('urgent')
    expect(queue.running()).toContain('running')
  })
})
