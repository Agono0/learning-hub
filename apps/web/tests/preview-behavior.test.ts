/**
 * Hover preview behavior (spec 05 KNW-571 timing, KNW-573 settings, KNW-574 cache). Pure modules,
 * driven by a fake clock so the delays and the expiry are checked without waiting.
 */
import { describe, expect, it, vi } from 'vitest'
import {
  PREVIEW_CLOSE_MS,
  PREVIEW_FADE_MS,
  PREVIEW_LONG_PRESS_MS,
  PREVIEW_OPEN_MS,
  PreviewTiming,
} from '@/lib/preview-timing'
import {
  PREVIEW_DELAY_MAX,
  PREVIEW_DELAY_MIN,
  PREVIEW_EXCERPT_MAX_SETTING,
  PREVIEW_EXCERPT_MIN,
  PREVIEW_SETTINGS_DEFAULT,
  checkPreviewSettings,
  parseStoredPreviewSettings,
  resetPreviewSettings,
  shouldFetchPreview,
} from '@/lib/preview-settings'
import {
  PREVIEW_CACHE_MAX,
  PREVIEW_CACHE_TTL_MS,
  PREVIEW_MAX_PARALLEL,
  PreviewCache,
} from '@/lib/preview-cache'

/** A clock the test advances by hand. */
function fakeClock() {
  let at = 0
  let seq = 0
  const timers = new Map<number, { fn: () => void; due: number }>()
  return {
    clock: {
      setTimer(fn: () => void, ms: number) {
        const id = ++seq
        timers.set(id, { fn, due: at + ms })
        return id
      },
      clearTimer(handle: unknown) {
        timers.delete(handle as number)
      },
    },
    advance(ms: number) {
      at += ms
      for (const [id, timer] of [...timers])
        if (timer.due <= at) {
          timers.delete(id)
          timer.fn()
        }
    },
    pending: () => timers.size,
  }
}

describe('PreviewTiming', () => {
  it('opens after 400 ms of hover and closes after 200 ms away', () => {
    const c = fakeClock()
    const seen: Array<string | null> = []
    const timing = new PreviewTiming({ clock: c.clock, onChange: (id) => seen.push(id) })
    timing.hover('a')
    c.advance(PREVIEW_OPEN_MS - 1)
    expect(timing.openId).toBeNull()
    c.advance(1)
    expect(timing.openId).toBe('a')
    timing.leave()
    c.advance(PREVIEW_CLOSE_MS - 1)
    expect(timing.openId).toBe('a')
    c.advance(1)
    expect(timing.openId).toBeNull()
    expect(seen).toEqual(['a', null])
  })

  it('keeps only one card open: a second hover replaces the first', () => {
    const c = fakeClock()
    const timing = new PreviewTiming({ clock: c.clock, onChange: () => {} })
    timing.hover('a')
    c.advance(PREVIEW_OPEN_MS)
    timing.hover('b')
    c.advance(PREVIEW_OPEN_MS)
    expect(timing.openId).toBe('b')
  })

  it('uses a long press on touch and opens nothing on an early release', () => {
    const c = fakeClock()
    const timing = new PreviewTiming({ clock: c.clock, onChange: () => {} })
    timing.press('a')
    c.advance(PREVIEW_LONG_PRESS_MS - 1)
    timing.release()
    c.advance(10_000)
    expect(timing.openId).toBeNull()
    timing.press('b')
    c.advance(PREVIEW_LONG_PRESS_MS)
    expect(timing.openId).toBe('b')
  })

  it('closes at once on Escape and opens nothing while dragging', () => {
    const c = fakeClock()
    const timing = new PreviewTiming({ clock: c.clock, onChange: () => {} })
    timing.hover('a')
    c.advance(PREVIEW_OPEN_MS)
    timing.escape()
    expect(timing.openId).toBeNull()
    timing.setDragging(true)
    timing.hover('b')
    c.advance(10_000)
    expect(timing.openId).toBeNull()
  })

  it('drops the fade when reduced motion is on', () => {
    const c = fakeClock()
    expect(new PreviewTiming({ clock: c.clock, onChange: () => {} }).fadeMs).toBe(PREVIEW_FADE_MS)
    expect(
      new PreviewTiming({ clock: c.clock, onChange: () => {}, reducedMotion: true }).fadeMs,
    ).toBe(0)
  })
})

describe('preview settings', () => {
  it('refuses a delay outside 200 to 1000 and a length outside 100 to 600', () => {
    expect(checkPreviewSettings({ delayMs: PREVIEW_DELAY_MIN - 1 })).toEqual({
      ok: false,
      problems: ['delay-out-of-range'],
    })
    expect(checkPreviewSettings({ delayMs: PREVIEW_DELAY_MAX + 1 }).ok).toBe(false)
    expect(checkPreviewSettings({ excerptChars: PREVIEW_EXCERPT_MIN - 1 }).ok).toBe(false)
    expect(checkPreviewSettings({ excerptChars: PREVIEW_EXCERPT_MAX_SETTING + 1 }).ok).toBe(false)
    expect(checkPreviewSettings({ enabled: 'yes' })).toEqual({
      ok: false,
      problems: ['bad-enabled'],
    })
  })

  it('fills missing fields from the defaults and restores every default in one action', () => {
    const verdict = checkPreviewSettings({ enabled: false })
    expect(verdict).toEqual({ ok: true, settings: { ...PREVIEW_SETTINGS_DEFAULT, enabled: false } })
    expect(resetPreviewSettings()).toEqual(PREVIEW_SETTINGS_DEFAULT)
  })

  it('reads stored settings and falls back to the defaults on junk', () => {
    expect(parseStoredPreviewSettings('{"delayMs":900}')).toEqual({
      ...PREVIEW_SETTINGS_DEFAULT,
      delayMs: 900,
    })
    expect(parseStoredPreviewSettings('not json')).toEqual(PREVIEW_SETTINGS_DEFAULT)
    expect(parseStoredPreviewSettings(null)).toEqual(PREVIEW_SETTINGS_DEFAULT)
  })

  it('makes no request when previews are off', () => {
    expect(shouldFetchPreview({ ...PREVIEW_SETTINGS_DEFAULT, enabled: false })).toBe(false)
    expect(shouldFetchPreview(PREVIEW_SETTINGS_DEFAULT)).toBe(true)
  })
})

describe('PreviewCache', () => {
  it('keeps 200 entries and drops the least recently used', () => {
    const cache = new PreviewCache<string>({ load: async (id) => id, now: () => 0 })
    for (let i = 0; i < PREVIEW_CACHE_MAX + 5; i++) cache.set(`p${i}`, `v${i}`)
    expect(cache.size).toBe(PREVIEW_CACHE_MAX)
    expect(cache.get('p0')).toBeUndefined()
    expect(cache.get(`p${PREVIEW_CACHE_MAX + 4}`)).toBe(`v${PREVIEW_CACHE_MAX + 4}`)
  })

  it('expires an entry after 5 minutes and drops it when the page is edited', () => {
    let at = 0
    const cache = new PreviewCache<string>({ load: async (id) => id, now: () => at })
    cache.set('a', 'one')
    at = PREVIEW_CACHE_TTL_MS - 1
    expect(cache.get('a')).toBe('one')
    at = PREVIEW_CACHE_TTL_MS
    expect(cache.get('a')).toBeUndefined()
    cache.set('b', 'two')
    cache.invalidate('b')
    expect(cache.get('b')).toBeUndefined()
  })

  it('runs at most two fetches at once and queues the rest', async () => {
    const started: string[] = []
    const gates: Array<() => void> = []
    const cache = new PreviewCache<string>({
      load: (id) =>
        new Promise<string>((resolve) => {
          started.push(id)
          gates.push(() => resolve(id))
        }),
    })
    const all = ['a', 'b', 'c', 'd'].map((id) => cache.preview(id))
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(started).toEqual(['a', 'b'])
    expect(cache.active).toBe(PREVIEW_MAX_PARALLEL)
    // Opening one gate lets exactly one queued fetch start, never more than two at a time.
    gates[0]!()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(started).toEqual(['a', 'b', 'c'])
    expect(cache.active).toBe(PREVIEW_MAX_PARALLEL)
    while (gates.length > 0) {
      gates.shift()!()
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
    expect(started).toEqual(['a', 'b', 'c', 'd'])
    await Promise.all(all)
  })

  it('serves a cached preview without loading again', async () => {
    const load = vi.fn(async (id: string) => `v:${id}`)
    const cache = new PreviewCache<string>({ load })
    expect(await cache.preview('a')).toBe('v:a')
    expect(await cache.preview('a')).toBe('v:a')
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('cancels a closed card and does not store its result', async () => {
    const signals: AbortSignal[] = []
    const cache = new PreviewCache<string>({
      load: (_id, signal) =>
        new Promise<string>((resolve) => {
          signals.push(signal)
          signal.addEventListener('abort', () => resolve('late'))
        }),
    })
    const run = cache.preview('a')
    await Promise.resolve()
    cache.cancel('a')
    await run
    expect(signals[0]!.aborted).toBe(true)
    expect(cache.get('a')).toBeUndefined()
  })
})
