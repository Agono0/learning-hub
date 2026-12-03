/**
 * The queue only flushed when reachability changed, so one failed attempt was enough to
 * park every waiting change until the app restarted: the retry was put on a backoff that
 * nothing ever woke up for. These pin the timer that closes that gap, and the rule that
 * two screens asking at once still send a change once.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  MAX_QUEUE_AGE_MS,
  type QueueStorage,
  type QueuedWrite,
  enqueueWrite,
  flushQueue,
  loadQueue,
  retryBackoffMs,
  saveQueue,
} from '@/lib/offline-queue'
import {
  PUMP_MAX_DELAY_MS,
  createQueuePump,
  nextFlushDelayMs,
  resetQueuePump,
  startQueuePump,
} from '@/lib/offline-queue-pump'

const T0 = 1_700_000_000_000

function memoryStorage(): QueueStorage {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  }
}

/** Timers a test drives by hand: nothing fires until `advance` says so. */
function manualClock() {
  let clock = T0
  let nextId = 1
  const scheduled = new Map<number, { at: number; fn: () => void }>()
  return {
    timers: {
      setTimeout: (fn: () => void, ms: number) => {
        const id = nextId++
        scheduled.set(id, { at: clock + ms, fn })
        return id
      },
      clearTimeout: (id: unknown) => void scheduled.delete(id as number),
    },
    now: () => clock,
    pending: () => scheduled.size,
    /** Move the clock forward and fire everything that came due, oldest first. */
    advance(ms: number) {
      const target = clock + ms
      for (;;) {
        const due = [...scheduled.entries()]
          .filter(([, entry]) => entry.at <= target)
          .sort((a, b) => a[1].at - b[1].at)[0]
        if (!due) break
        const [id, entry] = due
        scheduled.delete(id)
        clock = entry.at
        entry.fn()
      }
      clock = target
    },
  }
}

/** Let the pump's awaited flush and its follow-up arm run to completion. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

function queuedOne(storage: QueueStorage, at = T0): QueuedWrite {
  const { entries } = enqueueWrite(
    { path: '/api/cards/1', method: 'PATCH', body: { title: 'one' } },
    storage,
    at,
  )
  return entries[0]!
}

/** Put a write in the queue already carrying the backoff a failed flush would leave. */
function seedBackedOff(storage: QueueStorage, attempts = 1): QueuedWrite {
  const entry = queuedOne(storage)
  const backedOff: QueuedWrite = {
    ...entry,
    attempts,
    nextAttemptAt: T0 + retryBackoffMs(attempts - 1),
  }
  saveQueue([backedOff], storage)
  return backedOff
}

afterEach(() => {
  resetQueuePump()
  vi.unstubAllGlobals()
})

describe('nextFlushDelayMs', () => {
  it('says nothing is waiting for an empty queue', () => {
    expect(nextFlushDelayMs([], T0)).toBeNull()
  })

  it('sends a head with no backoff immediately', () => {
    expect(nextFlushDelayMs([{ ...queuedOne(memoryStorage()) }], T0)).toBe(0)
  })

  it('waits exactly the head entry backoff', () => {
    const entry = seedBackedOff(memoryStorage())
    expect(nextFlushDelayMs([entry], T0)).toBe(entry.nextAttemptAt! - T0)
  })

  it('sends a head whose attempt time has passed', () => {
    const entry = seedBackedOff(memoryStorage())
    expect(nextFlushDelayMs([entry], entry.nextAttemptAt! + 5)).toBe(0)
  })

  it('never asks for a wait longer than the cap', () => {
    const entry = seedBackedOff(memoryStorage())
    const far = { ...entry, nextAttemptAt: T0 + PUMP_MAX_DELAY_MS * 3 }
    expect(nextFlushDelayMs([far], T0)).toBe(PUMP_MAX_DELAY_MS)
  })

  it('reads the head only, because the queue replays in order', () => {
    const storage = memoryStorage()
    const head = seedBackedOff(storage)
    const later: QueuedWrite = { ...head, id: 'later', path: '/api/cards/2' }
    expect(nextFlushDelayMs([head, later], T0)).toBe(head.nextAttemptAt! - T0)
  })
})

describe('the queue pump', () => {
  it('sends a backed-off write when its attempt time arrives, with no reachability change', async () => {
    const storage = memoryStorage()
    const head = seedBackedOff(storage)
    const clock = manualClock()
    const flushes: number[] = []
    const pump = createQueuePump({
      load: () => loadQueue(storage),
      flush: async () => {
        flushes.push(clock.now())
        return flushQueue(
          async () => {
            throw new TypeError('Failed to fetch')
          },
          storage,
          clock.now(),
        )
      },
      now: clock.now,
      timers: clock.timers,
    })

    pump.kick()
    // Not due yet: the pump waits instead of hammering the server.
    expect(flushes).toEqual([])
    expect(clock.pending()).toBe(1)

    clock.advance(head.nextAttemptAt! - T0)
    await settle()

    expect(flushes).toEqual([head.nextAttemptAt])
  })

  it('arms the next attempt from the backoff a failed flush leaves behind', async () => {
    const storage = memoryStorage()
    seedBackedOff(storage)
    const clock = manualClock()
    const flushes: number[] = []
    const pump = createQueuePump({
      load: () => loadQueue(storage),
      flush: async () => {
        flushes.push(clock.now())
        return flushQueue(
          async () => {
            throw new TypeError('Failed to fetch')
          },
          storage,
          clock.now(),
        )
      },
      now: clock.now,
      timers: clock.timers,
    })

    pump.kick()
    clock.advance(retryBackoffMs(0))
    await settle()
    expect(flushes).toHaveLength(1)
    // The failed attempt raised the backoff and the pump is waiting on the new one.
    expect(clock.pending()).toBe(1)

    clock.advance(retryBackoffMs(1))
    await settle()
    expect(flushes).toHaveLength(2)
  })

  it('stops arming once the queue is empty', async () => {
    const storage = memoryStorage()
    queuedOne(storage)
    const clock = manualClock()
    const pump = createQueuePump({
      load: () => loadQueue(storage),
      flush: async () => flushQueue(async () => undefined, storage, clock.now()),
      now: clock.now,
      timers: clock.timers,
    })

    pump.kick()
    clock.advance(0)
    await settle()
    expect(loadQueue(storage)).toHaveLength(0)
    expect(clock.pending()).toBe(0)
    expect(pump.isActive()).toBe(false)
  })

  it('does not start a second flush while one is in flight', async () => {
    const storage = memoryStorage()
    queuedOne(storage)
    const clock = manualClock()
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    let calls = 0
    const pump = createQueuePump({
      load: () => loadQueue(storage),
      flush: async () => {
        calls++
        await gate
        return flushQueue(async () => undefined, storage, clock.now())
      },
      now: clock.now,
      timers: clock.timers,
    })

    pump.kick()
    clock.advance(0)
    await settle()
    expect(calls).toBe(1)

    pump.kick()
    clock.advance(0)
    await settle()
    expect(calls).toBe(1)

    release()
    await settle()
    expect(calls).toBe(1)
    expect(loadQueue(storage)).toHaveLength(0)
  })

  it('drops an expired entry instead of replaying it, and keeps going', async () => {
    const storage = memoryStorage()
    queuedOne(storage)
    const clock = manualClock()
    const pump = createQueuePump({
      load: () => loadQueue(storage),
      flush: async () => flushQueue(async () => undefined, storage, clock.now()),
      now: clock.now,
      timers: clock.timers,
    })
    // Move past the age limit before anything runs.
    clock.advance(MAX_QUEUE_AGE_MS + 1)

    pump.kick()
    clock.advance(0)
    await settle()
    expect(loadQueue(storage)).toHaveLength(0)
    expect(clock.pending()).toBe(0)
  })

  it('stops for good when told to', async () => {
    const storage = memoryStorage()
    seedBackedOff(storage)
    const clock = manualClock()
    let flushes = 0
    const pump = createQueuePump({
      load: () => loadQueue(storage),
      flush: async () => {
        flushes++
        return flushQueue(async () => undefined, storage, clock.now())
      },
      now: clock.now,
      timers: clock.timers,
    })

    pump.kick()
    pump.stop()
    clock.advance(PUMP_MAX_DELAY_MS)
    await settle()

    expect(flushes).toBe(0)
    expect(pump.isActive()).toBe(false)
    expect(clock.pending()).toBe(0)
  })

  it('survives a flush that throws, and re-reads the queue', async () => {
    const storage = memoryStorage()
    seedBackedOff(storage)
    const clock = manualClock()
    let flushes = 0
    const pump = createQueuePump({
      load: () => loadQueue(storage),
      flush: async () => {
        flushes++
        throw new Error('flush blew up')
      },
      now: clock.now,
      timers: clock.timers,
    })

    pump.kick()
    clock.advance(retryBackoffMs(0))
    await settle()
    expect(flushes).toBe(1)
    // Still waiting on the same head, so the pump arms again rather than going quiet.
    expect(clock.pending()).toBe(1)
  })
})

describe('the shared pump', () => {
  it('is one pump for every screen, and stops only when the last one lets go', async () => {
    const storage = memoryStorage()
    seedBackedOff(storage)
    const clock = manualClock()
    let flushes = 0
    const options = {
      load: () => loadQueue(storage),
      flush: async () => {
        flushes++
        return flushQueue(async () => undefined, storage, clock.now())
      },
      now: clock.now,
      timers: clock.timers,
    }

    const banner = startQueuePump(options)
    const settings = startQueuePump(options)
    expect(clock.pending()).toBe(1)

    banner.stop()
    // One screen left: the timer it armed is still the one that fires.
    expect(clock.pending()).toBe(1)

    clock.advance(retryBackoffMs(0))
    await settle()
    expect(flushes).toBe(1)

    settings.stop()
    expect(clock.pending()).toBe(0)
  })

  it('starts a fresh pump after the last screen unmounts', async () => {
    const storage = memoryStorage()
    seedBackedOff(storage)
    const clock = manualClock()
    let flushes = 0
    const options = {
      load: () => loadQueue(storage),
      flush: async () => {
        flushes++
        return flushQueue(async () => undefined, storage, clock.now())
      },
      now: clock.now,
      timers: clock.timers,
    }

    startQueuePump(options).stop()
    startQueuePump(options)
    clock.advance(retryBackoffMs(0))
    await settle()
    expect(flushes).toBe(1)
  })
})
