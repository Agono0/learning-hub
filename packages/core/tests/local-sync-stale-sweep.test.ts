import { describe, expect, it, vi } from 'vitest'
import { createStaleSweeper, type SweepTimers } from '../src/local-sync/stale-sweep'
import {
  SESSION_MAX_AGE_MS,
  SessionRegistry,
  SyncSession,
  type SyncSessionRecord,
} from '../src/local-sync/session'

function makeFakeTimers() {
  const callbacks = new Map<number, { fn: () => void; ms: number }>()
  let nextId = 1
  const timers: SweepTimers = {
    setInterval: (fn, ms) => {
      const id = nextId++
      callbacks.set(id, { fn, ms })
      return id
    },
    clearInterval: (handle) => {
      callbacks.delete(handle as number)
    },
  }
  const fire = () => {
    for (const { fn } of callbacks.values()) fn()
  }
  return { timers, callbacks, fire }
}

function makeRegistry(results: number[] = [0]) {
  let call = 0
  return {
    sweepStale: vi.fn((_now?: number) => {
      const value = results[Math.min(call, results.length - 1)]
      call++
      return value
    }),
  }
}

describe('stale sync sweeper timer (LSYN-004 rule 5)', () => {
  it('does nothing until start is called', () => {
    const fake = makeFakeTimers()
    const registry = makeRegistry()
    createStaleSweeper({ registry, intervalMs: 1000, timers: fake.timers })
    expect(fake.callbacks.size).toBe(0)
    expect(registry.sweepStale).not.toHaveBeenCalled()
  })

  it('sweeps on every tick at the given interval and stops cleanly', () => {
    const fake = makeFakeTimers()
    const registry = makeRegistry([2, 0, 1])
    const sweeper = createStaleSweeper({
      registry,
      intervalMs: 60_000,
      timers: fake.timers,
      now: () => 42,
    })
    sweeper.start()
    expect(sweeper.running).toBe(true)
    expect([...fake.callbacks.values()][0].ms).toBe(60_000)

    fake.fire()
    fake.fire()
    fake.fire()
    expect(registry.sweepStale).toHaveBeenCalledTimes(3)
    expect(registry.sweepStale).toHaveBeenCalledWith(42)

    sweeper.stop()
    expect(sweeper.running).toBe(false)
    expect(fake.callbacks.size).toBe(0)
    fake.fire()
    expect(registry.sweepStale).toHaveBeenCalledTimes(3)
  })

  it('start and stop are idempotent', () => {
    const fake = makeFakeTimers()
    const sweeper = createStaleSweeper({
      registry: makeRegistry(),
      intervalMs: 1000,
      timers: fake.timers,
    })
    sweeper.start()
    sweeper.start()
    expect(fake.callbacks.size).toBe(1)
    sweeper.stop()
    sweeper.stop()
    expect(fake.callbacks.size).toBe(0)
    expect(sweeper.running).toBe(false)
  })

  it('runOnce returns the number swept and does not change running state', () => {
    const registry = makeRegistry([3])
    const sweeper = createStaleSweeper({
      registry,
      intervalMs: 1000,
      timers: makeFakeTimers().timers,
      now: () => 7,
    })
    expect(sweeper.runOnce()).toBe(3)
    expect(registry.sweepStale).toHaveBeenCalledWith(7)
    expect(sweeper.running).toBe(false)
  })

  it('reports a failing sweep to onError and keeps the timer alive', () => {
    const fake = makeFakeTimers()
    const errors: unknown[] = []
    const boom = new Error('disk gone')
    const registry = {
      sweepStale: vi
        .fn<(now?: number) => number>()
        .mockImplementationOnce(() => {
          throw boom
        })
        .mockImplementation(() => 1),
    }
    const sweeper = createStaleSweeper({
      registry,
      intervalMs: 1000,
      timers: fake.timers,
      onError: (error) => errors.push(error),
    })
    sweeper.start()
    fake.fire()
    expect(errors).toEqual([boom])
    expect(sweeper.running).toBe(true)
    fake.fire()
    expect(registry.sweepStale).toHaveBeenCalledTimes(2)
    expect(errors).toHaveLength(1)
  })

  it('rejects a zero, negative, or non-finite interval', () => {
    const registry = makeRegistry()
    const timers = makeFakeTimers().timers
    expect(() => createStaleSweeper({ registry, intervalMs: 0, timers })).toThrow(RangeError)
    expect(() => createStaleSweeper({ registry, intervalMs: -5, timers })).toThrow(RangeError)
    expect(() => createStaleSweeper({ registry, intervalMs: Number.NaN, timers })).toThrow(
      RangeError,
    )
    expect(() =>
      createStaleSweeper({ registry, intervalMs: Number.POSITIVE_INFINITY, timers }),
    ).toThrow(RangeError)
  })

  it('abandons a session that went stale while the timer ran, through a real registry', () => {
    const fake = makeFakeTimers()
    let now = 9_000_000
    const records: SyncSessionRecord[] = []
    const registry = new SessionRegistry()
    const session = new SyncSession({
      id: 'sess-timer',
      peerId: 'peer-timer',
      transport: 'lan',
      role: 'host',
      recorder: { record: (entry) => records.push(entry) },
      now: () => now,
    })
    registry.tryStart(session)
    session.markConnected()

    const sweeper = createStaleSweeper({
      registry,
      intervalMs: 60_000,
      timers: fake.timers,
      now: () => now,
    })
    sweeper.start()

    fake.fire()
    expect(session.isTerminal).toBe(false)

    now += SESSION_MAX_AGE_MS + 1
    fake.fire()
    expect(session.isTerminal).toBe(true)
    expect(records.at(-1)?.lastError?.code).toBe('abandoned')
    expect(registry.activeFor('peer-timer')).toBeNull()
    sweeper.stop()
  })
})
