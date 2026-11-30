/**
 * The sync batcher (ENC-162): requests are coalesced, sent no more often than the interval, flushed
 * on an idle pause, and jittered by up to two seconds.
 */
import { describe, expect, it } from 'vitest'
import { createSyncBatcher } from '@/lib/sync-batcher'

function harness(start = 0) {
  let clock = start
  const timers: { fn: () => void; ms: number }[] = []
  let sends = 0
  const batcher = createSyncBatcher({
    send: () => {
      sends += 1
    },
    now: () => clock,
    random: () => 0,
    setTimer: (fn, ms) => {
      timers.push({ fn, ms })
      return timers.length
    },
    clearTimer: () => undefined,
  })
  const runNext = () => {
    const next = timers.shift()
    if (next) next.fn()
  }
  return {
    batcher,
    advance: (ms: number) => {
      clock += ms
    },
    runNext,
    sends: () => sends,
    clock: () => clock,
  }
}

describe('the sync batcher', () => {
  it('coalesces a burst of requests into one send', async () => {
    const h = harness()
    h.batcher.request()
    h.batcher.request()
    h.batcher.request()
    expect(h.batcher.state().pending).toBe(3)
    // First tick: no last send yet, so the batch goes out (after zero jitter).
    h.runNext()
    h.runNext()
    await Promise.resolve()
    expect(h.sends()).toBe(1)
    expect(h.batcher.state().pending).toBe(0)
  })

  it('waits out the interval before the next send', async () => {
    const h = harness()
    h.batcher.request()
    h.runNext()
    h.runNext()
    await new Promise((r) => setTimeout(r, 0))
    expect(h.sends()).toBe(1)
    // One second later a new request waits rather than sending.
    h.advance(1000)
    h.batcher.request()
    h.runNext()
    await Promise.resolve()
    expect(h.sends()).toBe(1)
    // Five seconds after the last send, the interval has elapsed and it goes.
    h.advance(5000)
    for (let i = 0; i < 4 && h.sends() < 2; i += 1) {
      h.runNext()
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(h.sends()).toBe(2)
  })
})
