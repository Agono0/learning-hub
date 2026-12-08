import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  CACHE_CATEGORIES,
  cacheBreakdown,
  offlineCopyIsSafe,
  offlineState,
} from '@learning-hub/core/marketplace/offline-ops'
import { CacheControlsView } from '../src/components/marketplace/CacheControlsPanel'
import { allOfflineStrings, offlineCopy } from '../src/lib/marketplace-offline-copy'

/**
 * What the offline screens say today (MKT-905, MKT-906), pinned before anything is moved onto the
 * core rules. Every assertion here is a sentence or a number a person can read on `/marketplace`;
 * if a swap to the core rules changes one of them, this file goes red and the change stops.
 */
const view = (over: Partial<Parameters<typeof CacheControlsView>[0]> = {}) =>
  renderToStaticMarkup(
    createElement(CacheControlsView, {
      lang: 'en',
      sizes: { savedPages: 348160, queuedInstalls: 2 },
      confirming: null,
      onClear: () => {},
      onConfirm: () => {},
      onBack: () => {},
      ...over,
    }),
  )

describe('the storage panel as it reads today (MKT-906)', () => {
  it('shows two rows, the saved bytes and the queued count, and nothing for empty categories', () => {
    const html = view()
    expect(html.match(/<li /g)).toHaveLength(2)
    expect(html).toContain('Offline storage')
    expect(html).toContain('Saved pages')
    expect(html).toContain('340 KB')
    expect(html).toContain('Queued installs')
    expect(html).toContain('>2<')
    // The spec's package and thumbnail categories have no data, so they are absent rather than zero.
    expect(html).not.toContain('Packages')
    expect(html).not.toContain('Thumbnails')
  })

  it('says nothing is saved, with both clear buttons disabled', () => {
    const html = view({ sizes: { savedPages: 0, queuedInstalls: 0 } })
    expect(html).toContain('Nothing is saved on this device.')
    expect(html).toContain('0 KB')
    expect(html.match(/disabled=""/g)).toHaveLength(3)
  })

  it('asks before cancelling queued installs, with the count in words', () => {
    expect(view({ confirming: 'queued' })).toContain('This cancels 2 queued installs. Continue?')
    expect(view({ sizes: { savedPages: 10, queuedInstalls: 1 }, confirming: 'all' })).toContain(
      'This cancels 1 queued install. Continue?',
    )
  })

  it('promises that installed themes and the reader pages are never counted or removed', () => {
    expect(view()).toContain(
      'Your installed themes and your own pages are never counted or removed here.',
    )
  })

  it('says all of it in Arabic, with the digits the app formatter gives by default (Latin)', () => {
    const html = view({ lang: 'ar' })
    expect(html).toContain('التخزين دون اتصال')
    expect(html).toContain('الصفحات المحفوظة')
    // formatCacheNumber goes through the one app formatter: the stored numerals setting, Latin by default.
    expect(html).toMatch(/340[^<\dA-Za-z]{0,3}ك\.ب/)
    expect(html).toContain('>2<')
  })
})

describe('the offline copy as it reads today (MKT-905)', () => {
  it('keeps the sentences the offline page and item page show', () => {
    const en = offlineCopy('en')
    const ar = offlineCopy('ar')
    expect(en.text('offlineLine', { age: '2 hours ago' })).toBe(
      'You are offline. Showing the page you saved 2 hours ago.',
    )
    expect(en.text('noPageSaved')).toBe(
      'You are offline and this page was never saved. It will load when you reconnect.',
    )
    expect(en.text('detailNeedsConnection', { name: 'Dusk' })).toBe(
      'Dusk: details need a connection.',
    )
    expect(ar.text('offlineLine', { age: 'قبل ساعتين' })).toBe(
      'أنت غير متصل. تظهر الصفحة التي حفظتها قبل ساعتين.',
    )
    expect(ar.text('detailNeedsConnectionBare')).toBe('التفاصيل تحتاج إلى اتصال.')
  })

  it('keeps the numeral out of a counted noun it cannot agree with (MKT-901)', () => {
    const ar = offlineCopy('ar')
    // "من التثبيتات" reads the same for 2, 3 and 11, where a counted noun would need the dual,
    // the plural and the singular accusative in turn.
    expect(ar.text('storageConfirmQueued', { n: '2' })).toBe(
      'سيُلغى 2 من التثبيتات المنتظرة. هل تتابع؟',
    )
    expect(ar.text('storageConfirmQueued', { n: '11' })).toBe(
      'سيُلغى 11 من التثبيتات المنتظرة. هل تتابع؟',
    )
    expect(ar.text('flushed', { done: 3, failed: 1 })).toBe(
      'انتهت التثبيتات المنتظرة: نجح 3 وفشل 1.',
    )
  })

  it('never says "not found" in either language, checked by the core guard (rule 7)', () => {
    for (const text of allOfflineStrings('en')) expect(offlineCopyIsSafe(text)).toBe(true)
    for (const text of allOfflineStrings('ar')) expect(offlineCopyIsSafe(text)).toBe(true)
    // The guard is a guard: it rejects the phrase it exists to keep out.
    expect(offlineCopyIsSafe('This theme was not found.')).toBe(false)
  })
})

describe('why these screens are not moved onto the core rules yet', () => {
  it('the core cache breakdown counts four categories in whole megabytes, the panel two rows in KB', () => {
    const core = cacheBreakdown({ listings: 348160, 'queued-installs': 2 })
    expect(core.map((row) => row.category)).toEqual([...CACHE_CATEGORIES])
    expect(core).toHaveLength(4)
    // 348160 bytes is "340 KB" in the panel and "0 MB" here: the same number, two different screens.
    expect(core[0]!.label).toBe('0 MB')
    expect(view()).toContain('340 KB')
  })

  it('the core offline state carries its own English sentences and an online kind the screen cannot use', () => {
    const offline = offlineState({
      surface: 'detail',
      online: false,
      hasCache: false,
      themeName: 'Dusk',
    })
    expect(offline.headline).toBe('Dusk: details need a connection.')
    expect(offlineState({ surface: 'browse', online: true, hasCache: true }).kind).toBe(
      'detail-cached',
    )
    expect(offlineState({ surface: 'browse', online: true, hasCache: true }).headline).toBe('')
  })
})
