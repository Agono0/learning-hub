import { describe, expect, it } from 'vitest'
import {
  PREVIEW_CACHE_MAX,
  PREVIEW_CACHE_TTL_MS,
  PREVIEW_MAX_PARALLEL,
  PreviewCache,
} from '@/lib/preview-cache'

/** A loader whose promises the test settles by hand, so ordering is under the test's control. */
function manualLoader() {
  const calls: Array<{
    id: string
    signal: AbortSignal
    resolve: (v: string) => void
    reject: (e: unknown) => void
  }> = []
  const load = (id: string, signal: AbortSignal) =>
    new Promise<string>((resolve, reject) => calls.push({ id, signal, resolve, reject }))
  return { calls, load }
}
const tick = () => new Promise((r) => setTimeout(r, 0))

describe('PreviewCache (spec 05 KNW-574)', () => {
  it('uses the documented limits', () => {
    expect(PREVIEW_CACHE_MAX).toBe(200)
    expect(PREVIEW_CACHE_TTL_MS).toBe(300_000)
    expect(PREVIEW_MAX_PARALLEL).toBe(2)
  })

  it('serves a second request from the cache without loading again', async () => {
    let loads = 0
    const cache = new PreviewCache<string>({
      load: async (id) => {
        loads += 1
        return `text of ${id}`
      },
    })
    expect(await cache.preview('a')).toBe('text of a')
    expect(await cache.preview('a')).toBe('text of a')
    expect(loads).toBe(1)
  })

  it('expires an entry once its time to live has passed', () => {
    let t = 1000
    const cache = new PreviewCache<string>({ load: async () => 'x', now: () => t, ttlMs: 100 })
    cache.set('a', 'one')
    t = 1099
    expect(cache.get('a')).toBe('one')
    t = 1100
    expect(cache.get('a')).toBeUndefined()
    expect(cache.size).toBe(0)
  })

  it('drops the least recently used entry when full, and a read counts as use', () => {
    const cache = new PreviewCache<string>({ load: async () => 'x', max: 2 })
    cache.set('a', '1')
    cache.set('b', '2')
    cache.get('a') // a is now newer than b
    cache.set('c', '3')
    expect(cache.get('b')).toBeUndefined()
    expect(cache.get('a')).toBe('1')
    expect(cache.get('c')).toBe('3')
  })

  it('invalidate makes the next preview load fresh text', async () => {
    let n = 0
    const cache = new PreviewCache<string>({ load: async () => `v${++n}` })
    expect(await cache.preview('p')).toBe('v1')
    cache.invalidate('p')
    expect(await cache.preview('p')).toBe('v2')
  })

  it('runs at most two fetches at once and starts the next when one ends', async () => {
    const { calls, load } = manualLoader()
    const cache = new PreviewCache<string>({ load })
    const p = ['a', 'b', 'c'].map((id) => cache.preview(id))
    expect(calls.map((c) => c.id)).toEqual(['a', 'b'])
    expect(cache.active).toBe(2)
    calls[0]!.resolve('first')
    await p[0]
    await tick()
    expect(calls.map((c) => c.id)).toEqual(['a', 'b', 'c'])
    calls[1]!.resolve('second')
    calls[2]!.resolve('third')
    expect(await Promise.all(p)).toEqual(['first', 'second', 'third'])
    expect(cache.active).toBe(0)
  })

  it('shares one fetch between two callers asking for the same page', async () => {
    const { calls, load } = manualLoader()
    const cache = new PreviewCache<string>({ load })
    const one = cache.preview('same')
    const two = cache.preview('same')
    expect(calls).toHaveLength(1)
    calls[0]!.resolve('shared')
    expect(await Promise.all([one, two])).toEqual(['shared', 'shared'])
  })

  it('cancel aborts a running fetch and does not cache its late result', async () => {
    const { calls, load } = manualLoader()
    const cache = new PreviewCache<string>({ load })
    const result = cache.preview('gone')
    cache.cancel('gone')
    expect(calls[0]!.signal.aborted).toBe(true)
    calls[0]!.resolve('late')
    await result
    expect(cache.get('gone')).toBeUndefined()
  })

  it('cancel removes a queued fetch before it ever starts', async () => {
    const { calls, load } = manualLoader()
    const cache = new PreviewCache<string>({ load, parallel: 1 })
    void cache.preview('first')
    void cache.preview('queued').catch(() => {})
    cache.cancel('queued')
    calls[0]!.resolve('F')
    await tick()
    expect(calls.map((c) => c.id)).toEqual(['first'])
  })

  it('rejects with AbortError when the caller signal is already aborted', async () => {
    const { load } = manualLoader()
    const cache = new PreviewCache<string>({ load })
    const ctl = new AbortController()
    ctl.abort()
    await expect(cache.preview('x', ctl.signal)).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('a failed load is not cached, so the next call tries again', async () => {
    let n = 0
    const cache = new PreviewCache<string>({
      load: async () => {
        n += 1
        if (n === 1) throw new Error('offline')
        return 'ok'
      },
    })
    await expect(cache.preview('p')).rejects.toThrow('offline')
    expect(await cache.preview('p')).toBe('ok')
  })
})
