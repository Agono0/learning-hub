/**
 * Free space is what is left, not what the browser will allow.
 *
 * `navigator.storage.estimate()` answers `{ quota, usage }`: the allowance the origin may use, and
 * what it already holds. Three decisions are stated in free space - the "<ceiling> of <free> free
 * (N%)" line, the cache ceiling computed from it, and the prefetch gate - so the signal has to be
 * the difference. A device with half a gigabyte left must not read as ten.
 *
 * One case per decision, so a fix that corrects the label and leaves the ceiling and the gate
 * reading the allowance cannot pass.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { readSignals } from '@/components/PlatformDeviceFactsPanel'
import { deviceFactParts } from '@/lib/platform-device-facts'

const GiB = 1024 ** 3

function stubEstimate(estimate: { quota?: number; usage?: number } | null) {
  Object.defineProperty(navigator, 'storage', {
    configurable: true,
    value: estimate === null ? undefined : { estimate: async () => estimate },
  })
}

afterEach(() => {
  Object.defineProperty(navigator, 'storage', { configurable: true, value: undefined })
})

const nearlyFull = () => stubEstimate({ quota: 10 * GiB, usage: 9.5 * GiB })
const fact = async (key: string) =>
  deviceFactParts(await readSignals(100)).find((part) => part.key === key)!

describe('readSignals', () => {
  it('reads free space as the allowance minus what is stored', async () => {
    nearlyFull()
    expect((await readSignals(100)).freeBytes).toBe(0.5 * GiB)
  })

  it('keeps the allowance itself on its own field', async () => {
    nearlyFull()
    expect((await readSignals(100)).quotaBytes).toBe(10 * GiB)
  })

  it('states the free figure and the cache ceiling in that free space', async () => {
    nearlyFull()
    // The ceiling is 5% of 0.5 GiB, which rounds to 0.0 at one decimal.
    expect((await fact('cache')).params).toEqual({ ceiling: '0.0', free: '0.5', pct: 5 })
  })

  it('stops prefetching on a disk that is nearly full', async () => {
    nearlyFull()
    expect((await fact('prefetch')).valueKey).toBe('prefetch.stopped')
  })

  it('treats a withheld usage as nothing stored yet', async () => {
    stubEstimate({ quota: 10 * GiB })
    const signals = await readSignals(100)
    expect(signals.freeBytes).toBe(10 * GiB)
    expect(signals.quotaBytes).toBe(10 * GiB)
  })

  it('answers null when the browser withholds the estimate', async () => {
    stubEstimate(null)
    const signals = await readSignals(100)
    expect(signals.freeBytes).toBeNull()
    expect(signals.quotaBytes).toBeNull()
  })
})
