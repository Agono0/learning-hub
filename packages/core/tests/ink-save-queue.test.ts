/**
 * Ink written after the pen stops (spec 18/20 IRQ-001 rule 4).
 *
 * The rule is about the pointer loop: a save may not be awaited from it. So the queue is driven here with
 * an injected clock — no fake timers, no stopwatch — and the assertions are about what was sent, when, and
 * how many requests a page that changed several times costs.
 */
import { describe, expect, it } from 'vitest'
import { InkSaveQueue, SAVE_SETTLE_MS } from '../src/ink/save-queue'

/** Let every pending microtask and timer run, so a settled save is settled. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

/** A clock the test moves by hand, so "after the page is still" is a fact and not a wait. */
function clock() {
  let next = 1
  const jobs = new Map<number, () => void>()
  return {
    schedule: (run: () => void, _ms: number) => {
      const id = next++
      jobs.set(id, run)
      return id
    },
    cancel: (handle: unknown) => {
      jobs.delete(handle as number)
    },
    /** Run every scheduled job, as the page being still would. */
    tick: () => {
      const due = [...jobs.entries()]
      jobs.clear()
      for (const [, run] of due) run()
    },
    pending: () => jobs.size,
  }
}

describe('a page that changes several times', () => {
  it('sends once, with the newest payload, and only after the page is still', async () => {
    const c = clock()
    const sent: string[] = []
    const queue = new InkSaveQueue<string>({
      send: async (payload) => {
        sent.push(payload)
      },
      schedule: c.schedule,
      cancel: c.cancel,
    })
    queue.push('one')
    queue.push('two')
    queue.push('three')
    // Nothing left the pointer loop: the timer is still pending and nothing was sent.
    expect(sent).toEqual([])
    expect(queue.pendingPayload()).toBe('three')
    expect(queue.stats()).toEqual({ sent: 0, coalesced: 2, failed: 0 })
    c.tick()
    await settle()
    expect(sent).toEqual(['three'])
    expect(queue.stats().sent).toBe(1)
    expect(queue.pendingPayload()).toBeNull()
  })

  it('settles after the pause it is given', () => {
    const c = clock()
    const seen: number[] = []
    const queue = new InkSaveQueue<number>({
      send: async () => undefined,
      settleMs: SAVE_SETTLE_MS,
      schedule: (run, ms) => {
        seen.push(ms)
        return c.schedule(run, ms)
      },
      cancel: c.cancel,
    })
    queue.push(1)
    expect(seen).toEqual([SAVE_SETTLE_MS])
  })
})

describe('a slow save', () => {
  it('sends the edit that arrived during it after it, never before', async () => {
    const c = clock()
    const order: string[] = []
    let release: (() => void) | null = null
    const queue = new InkSaveQueue<string>({
      send: (payload) =>
        new Promise<void>((resolve) => {
          order.push(`start:${payload}`)
          release = () => {
            order.push(`end:${payload}`)
            resolve()
          }
        }),
      schedule: c.schedule,
      cancel: c.cancel,
    })
    queue.push('first')
    c.tick()
    // The first write is in flight; a new edit arrives while it is.
    expect(queue.isSending()).toBe(true)
    queue.push('second')
    expect(order).toEqual(['start:first'])
    release!()
    await settle()
    expect(order).toEqual(['start:first', 'end:first'])
    c.tick()
    expect(order).toEqual(['start:first', 'end:first', 'start:second'])
    release!()
    await settle()
    expect(queue.stats()).toEqual({ sent: 2, coalesced: 0, failed: 0 })
  })
})

describe('a failed save', () => {
  it('keeps the newest payload, counts the failure and tries again on the next edit', async () => {
    const c = clock()
    const errors: unknown[] = []
    const sent: string[] = []
    let fail = true
    const queue = new InkSaveQueue<string>({
      send: async (payload) => {
        if (fail) throw new Error('offline')
        sent.push(payload)
      },
      onError: (error) => errors.push(error),
      schedule: c.schedule,
      cancel: c.cancel,
    })
    queue.push('kept')
    c.tick()
    await settle()
    expect(errors).toHaveLength(1)
    expect(queue.stats()).toEqual({ sent: 0, coalesced: 0, failed: 1 })
    expect(queue.pendingPayload()).toBe('kept')
    fail = false
    queue.push('newer')
    c.tick()
    await settle()
    expect(sent).toEqual(['newer'])
    expect(queue.pendingPayload()).toBeNull()
  })
})

describe('a closed queue', () => {
  it('never sends again and never schedules', async () => {
    const c = clock()
    const sent: string[] = []
    const queue = new InkSaveQueue<string>({
      send: async (payload) => {
        sent.push(payload)
      },
      schedule: c.schedule,
      cancel: c.cancel,
    })
    queue.push('dropped')
    queue.close()
    expect(c.pending()).toBe(0)
    queue.push('also dropped')
    c.tick()
    await settle()
    expect(sent).toEqual([])
  })
})
