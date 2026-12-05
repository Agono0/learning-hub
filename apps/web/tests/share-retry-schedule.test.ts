/** CAP-12: the share retry schedule over an injected clock (SHR-010). */
import { describe, expect, it } from 'vitest'
import {
  SHARE_RETRY_KEY,
  createShareRetryScheduler,
  type ShareRetryRow,
} from '../src/lib/share-retry-schedule'

const DAY = 24 * 60 * 60 * 1000

function harness(opts: { storage?: Map<string, string>; now?: number; succeedAt?: number } = {}) {
  let now = opts.now ?? 0
  const storage = opts.storage ?? new Map<string, string>()
  let rows: ShareRetryRow[] = [{ clientId: 'a', state: 'waiting', tries: 1 }]
  const timers: { at: number; fn: () => void }[] = []
  const drains: number[] = []
  const scheduler = createShareRetryScheduler({
    now: () => now,
    storage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => void storage.set(k, v),
    },
    setTimer: (fn, ms) => {
      const t = { at: now + ms, fn }
      timers.push(t)
      return t
    },
    clearTimer: (h) => {
      const i = timers.indexOf(h as (typeof timers)[number])
      if (i >= 0) timers.splice(i, 1)
    },
    list: async () => rows,
    remove: async (id) => {
      rows = rows.filter((r) => r.clientId !== id)
    },
    drain: async () => {
      drains.push(now)
      if (opts.succeedAt !== undefined && drains.length >= opts.succeedAt) rows = []
      else rows = rows.map((r) => ({ ...r, tries: r.tries + 1 }))
    },
  })
  /** Advance the clock, firing due timers in order. */
  async function advance(ms: number) {
    const end = now + ms
    for (;;) {
      timers.sort((x, y) => x.at - y.at)
      const t = timers[0]
      if (t === undefined || t.at > end) break
      timers.shift()
      now = Math.max(now, t.at)
      t.fn()
      await new Promise((r) => setTimeout(r, 0))
    }
    now = end
  }
  return { scheduler, advance, drains, storage, rows: () => rows, setNow: (n: number) => (now = n) }
}

describe('share retry schedule', () => {
  it('retries a failed share at 2, 8 and 30 s after each failure, then stops', async () => {
    const h = harness()
    await h.scheduler.sync()
    await h.advance(120_000)
    expect(h.drains).toEqual([2000, 10_000, 40_000])
    expect(h.scheduler.entry('a')?.nextAttemptAt).toBeNull()
  })

  it('stops after a success', async () => {
    const h = harness({ succeedAt: 2 })
    await h.scheduler.sync()
    await h.advance(120_000)
    expect(h.drains).toEqual([2000, 10_000])
    expect(h.scheduler.entry('a')).toBeNull()
  })

  it('continues the same budget after a reopen instead of restarting it', async () => {
    const first = harness()
    await first.scheduler.sync()
    await first.advance(2500) // one retry sent, next due at 10 s
    first.scheduler.stop()
    const second = harness({ storage: first.storage, now: 70_000 })
    await second.scheduler.sync()
    expect(second.scheduler.entry('a')?.retries).toBe(1)
    await second.advance(0)
    expect(second.drains).toEqual([70_000]) // overdue, sent at once, not after a fresh 2 s
    await second.advance(30_000)
    expect(second.drains).toEqual([70_000, 100_000])
  })

  it('drops the payload after seven days with one notice', async () => {
    const h = harness()
    await h.scheduler.sync()
    await h.advance(120_000)
    h.setNow(120_000 + 7 * DAY + 1)
    await h.scheduler.sync()
    expect(h.rows()).toEqual([])
    expect(h.scheduler.takeDroppedNotice()).toBe(1)
    expect(h.scheduler.takeDroppedNotice()).toBe(0)
    expect(JSON.parse(h.storage.get(SHARE_RETRY_KEY) ?? '{}').entries).toEqual({})
  })

  it('does not schedule a row that has not failed yet', async () => {
    const h = harness()
    h.rows()[0]!.tries = 0
    await h.scheduler.sync()
    await h.advance(60_000)
    expect(h.drains).toEqual([])
  })
})
