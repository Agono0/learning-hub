/**
 * Offline cache safety (sw.js).
 *
 * sw.js runs inside a service worker with no module graph, so it cannot be
 * imported and unit tested the usual way. These tests read its source, run the
 * one pure function it defines (`trimCache`) against a fake Cache, and pin the
 * three properties an offline cache has to hold to stay honest:
 *
 * 1. It never stores a response that failed. A cached 500 is served later as
 *    that route's offline copy, and it outlives the outage that produced it.
 * 2. Every write is awaited. A floating put can be lost when the worker is torn
 *    down right after respondWith resolves, which reads as "cached" and is not.
 * 3. Both caches are bounded, so a phone does not accumulate every route and
 *    every API URL it ever visited.
 * 4. A saved API copy expires. Past a day it is no longer "the last saved
 *    copy", it is a claim about a state nobody checked.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const src = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')

/** The navigation branch: the block that decides what a page request caches. */
function navigationBranch(): string {
  const start = src.indexOf("if (req.mode === 'navigate')")
  expect(start).toBeGreaterThan(-1)
  const end = src.indexOf("if (url.pathname.startsWith('/api/'))")
  expect(end).toBeGreaterThan(start)
  return src.slice(start, end)
}

/** The API branch: everything from the API path check to the push handler. */
function apiBranch(): string {
  const start = src.indexOf("if (url.pathname.startsWith('/api/'))")
  const end = src.indexOf("self.addEventListener('push'")
  expect(start).toBeGreaterThan(-1)
  expect(end).toBeGreaterThan(start)
  return src.slice(start, end)
}

describe('the offline cache stays honest', () => {
  it('never writes a response without awaiting the put', () => {
    const puts = src.match(/cache\.put\(/g) ?? []
    const awaited = src.match(/await cache\.put\(/g) ?? []
    expect(puts.length).toBeGreaterThan(0)
    expect(awaited.length).toBe(puts.length)
  })

  it('only caches a page that rendered', () => {
    const nav = navigationBranch()
    const guard = nav.indexOf('if (res.ok && !res.redirected)')
    const put = nav.indexOf('cache.put(')
    expect(guard).toBeGreaterThan(-1)
    expect(put).toBeGreaterThan(guard)
  })

  it('only caches a successful API response', () => {
    const api = apiBranch()
    const guard = api.indexOf('if (res.ok)')
    const put = api.indexOf('cache.put(')
    expect(guard).toBeGreaterThan(-1)
    expect(put).toBeGreaterThan(guard)
  })

  it('trims the page cache and the API cache after writing', () => {
    expect(navigationBranch()).toContain('trimCache(cache, MAX_PAGES)')
    expect(apiBranch()).toContain('trimCache(cache, MAX_API)')
  })

  it('has bumped past the version that cached error pages', () => {
    const match = src.match(/const VERSION = 'lh-sw-v(\d+)'/)
    expect(match).not.toBeNull()
    expect(Number(match?.[1])).toBeGreaterThanOrEqual(2)
  })

  it('stamps every saved API copy with the moment it was stored', () => {
    const api = apiBranch()
    expect(api).toContain('stampCopy(res.clone(), Date.now())')
    expect(src).toContain("headers.set('x-lh-cached-at', String(now))")
  })

  it('refuses a saved copy older than a day and drops it', () => {
    const api = apiBranch()
    expect(api).toContain("isStaleCopy(hit.headers.get('x-lh-cached-at'), Date.now())")
    expect(api).toContain('await cache.delete(req)')
    // The offline answer, not the stale copy, is what the page sees then.
    const dropped = api.indexOf('await cache.delete(req)')
    const offline = api.indexOf("error: 'offline'")
    expect(dropped).toBeGreaterThan(-1)
    expect(offline).toBeGreaterThan(-1)
    expect(dropped).toBeLessThan(offline)
  })

  it('isStaleCopy treats a missing stamp as stale and one day as the edge', async () => {
    const start = src.indexOf('function isStaleCopy')
    expect(start).toBeGreaterThan(-1)
    const end = src.indexOf('\n}', start) + 2
    const day = 24 * 60 * 60 * 1000
    const maxAgeExpr = src.match(/const MAX_API_AGE_MS = ([^\n]+)/)?.[1]?.trim()
    expect(maxAgeExpr).toBeTruthy()
    const maxAge = new Function(`return (${maxAgeExpr})`)() as number
    expect(maxAge).toBe(day)
    const isStaleCopy = new Function(
      'MAX_API_AGE_MS',
      `${src.slice(start, end)}; return isStaleCopy;`,
    )(maxAge) as (header: string | null, now: number) => boolean

    const now = 1_800_000_000_000
    expect(isStaleCopy(null, now)).toBe(true)
    expect(isStaleCopy('not-a-number', now)).toBe(true)
    expect(isStaleCopy('0', now)).toBe(true)
    expect(isStaleCopy(String(now - 1000), now)).toBe(false)
    expect(isStaleCopy(String(now - day), now)).toBe(false)
    expect(isStaleCopy(String(now - day - 1), now)).toBe(true)
  })

  it('trimCache drops the oldest entries first and leaves the cache under the cap', async () => {
    const start = src.indexOf('async function trimCache')
    expect(start).toBeGreaterThan(-1)
    const end = src.indexOf('\n}', start) + 2
    const source = src.slice(start, end)
    const trimCache = new Function(`${source}; return trimCache;`)() as (
      cache: unknown,
      max: number,
    ) => Promise<void>

    const keys = Array.from({ length: 45 }, (_, i) => `page-${i}`)
    const deleted: string[] = []
    const cache = {
      keys: async () => keys.map((k) => ({ url: k })),
      delete: async (key: { url: string }) => {
        deleted.push(key.url)
        return true
      },
    }

    await trimCache(cache, 40)
    expect(deleted).toEqual(['page-0', 'page-1', 'page-2', 'page-3', 'page-4'])

    // A cache already under the cap is left alone.
    deleted.length = 0
    await trimCache({ ...cache, keys: async () => keys.slice(0, 3).map((k) => ({ url: k })) }, 40)
    expect(deleted).toEqual([])
  })
})
