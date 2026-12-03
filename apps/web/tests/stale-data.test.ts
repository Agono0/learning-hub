/**
 * @file apps/web/tests/stale-data.test.ts
 * @description Marking cached reads as cached (spec 16.15 ODN-008).
 *
 * The cases follow the rules in order: one line with the age in relative words, the line only for
 * cached data, a count marked rather than shown as current, refresh offered only when it can work,
 * no write replayed from a cache, a downloaded copy dated, and the stronger line past a week. The
 * clock is passed in, so no case waits and none depends on when the suite runs.
 */

import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  STALE_AFTER_DAYS,
  ageWords,
  documentCopy,
  markedCount,
  mayReplayWrite,
  refreshEnabled,
  staleNotice,
  type CachedRead,
} from '@/platform/cache'

const HOUR = 3_600_000
const DAY = 24 * HOUR

const en = createTranslator('en')
const ar = createTranslator('ar')

/** A read the cache answered, saved at a fixed moment. */
function cached<T>(value: T, cachedAtMs = 1_000_000): CachedRead<T> {
  return { value, source: 'cache', cachedAtMs }
}

/** A read the server answered. */
function live<T>(value: T, cachedAtMs = 1_000_000): CachedRead<T> {
  return { value, source: 'live', cachedAtMs }
}

describe('ODN-008 stale data is marked, never hidden', () => {
  it('says when a cached view was last updated, in relative words', () => {
    const notice = staleNotice(cached('shelf', 1_000_000), {
      nowMs: 1_000_000 + 2 * HOUR,
      connection: 'online',
      t: en,
    })
    expect(notice).toEqual({
      text: 'Updated 2 hours ago',
      ageMs: 2 * HOUR,
      strong: false,
      canRefresh: true,
    })
  })

  it('says nothing at all when the data is live', () => {
    const notice = staleNotice(live('shelf'), {
      nowMs: 1_000_000 + 2 * HOUR,
      connection: 'online',
      t: en,
    })
    expect(notice).toBeNull()
  })

  it('asks the reader to refresh once a copy is more than a week old', () => {
    const older = (STALE_AFTER_DAYS + 1) * DAY
    const notice = staleNotice(cached('doc', 1_000_000), {
      nowMs: 1_000_000 + older,
      connection: 'online',
      t: en,
    })
    expect(notice?.strong).toBe(true)
    expect(notice?.text).toBe('Updated 8 days ago. Refresh when you can.')
  })

  it('offers refresh only when the connection can answer', () => {
    expect(refreshEnabled('online')).toBe(true)
    expect(refreshEnabled('offline')).toBe(false)
    expect(refreshEnabled('server_down')).toBe(false)
    const notice = staleNotice(cached('shelf'), {
      nowMs: 1_000_000 + HOUR,
      connection: 'offline',
      t: en,
    })
    expect(notice?.canRefresh).toBe(false)
  })

  it('marks a stale count instead of showing it as current', () => {
    expect(markedCount(12, live(0), en)).toEqual({ value: 12, stale: false, text: '12' })
    expect(markedCount(12, cached(0), en)).toEqual({ value: 12, stale: true, text: '12 · cached' })
  })

  it('dates a cached document as a downloaded copy', () => {
    const copy = documentCopy(cached('doc', Date.UTC(2025, 11, 3, 9)), en)
    expect(copy).toBe('Downloaded copy, saved Dec 3, 2025')
  })

  it('never replays a write from a cache', () => {
    expect(mayReplayWrite(cached('doc'))).toBe(false)
    expect(mayReplayWrite(live('doc'))).toBe(false)
  })

  it('reads in the reader language, including the relative phrase', () => {
    const notice = staleNotice(cached('shelf', 1_000_000), {
      nowMs: 1_000_000 + 2 * HOUR,
      connection: 'online',
      t: ar,
    })
    expect(notice?.text.startsWith('آخر تحديث')).toBe(true)
    expect(notice?.text).toContain('ساعتين')
    expect(markedCount(12, cached(0), ar).text).toContain('نسخة محفوظة')
  })

  it('shows Latin digits in the Arabic relative phrase by default, Arabic-Indic only under arab', () => {
    const prefs = new Map<string, string>()
    ;(globalThis as unknown as { window: unknown }).window = {
      localStorage: { getItem: (k: string) => prefs.get(k) ?? null },
    }
    try {
      expect(ageWords(5 * 60_000, 'ar')).toMatch(/5/)
      expect(ageWords(5 * 60_000, 'ar')).not.toMatch(/[٠-٩]/)
      prefs.set('language.numerals', JSON.stringify('arab'))
      expect(ageWords(5 * 60_000, 'ar')).toMatch(/٥/)
      expect(ageWords(5 * 60_000, 'ar')).not.toMatch(/[0-9]/)
    } finally {
      delete (globalThis as unknown as { window?: unknown }).window
    }
  })

  it('has words for the ages a reader actually sees', () => {
    expect(ageWords(0)).toBe('now')
    expect(ageWords(5 * 60_000)).toBe('5 minutes ago')
    expect(ageWords(DAY)).toBe('yesterday')
    expect(ageWords(40 * DAY)).toBe('last month')
  })
})
