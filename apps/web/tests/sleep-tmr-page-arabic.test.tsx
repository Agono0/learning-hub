/**
 * @file apps/web/tests/sleep-tmr-page-arabic.test.tsx
 * @description The /sleep-tmr page paints its own chrome from the catalog in both locales (#2457).
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import React from 'react'
import SleepTmrPage from '../app/sleep-tmr/page'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/s4-page-chrome'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/s4-page-chrome.ar'

const locale = vi.hoisted(() => ({ value: 'ar' }))

vi.mock('../src/lib/settings-store', () => {
  const read = (key: string) => (key === 'language.locale' ? locale.value : undefined)
  return {
    useStoredSetting: read,
    readStoredSetting: read,
    SETTINGS_CHANGED_EVENT: 'lh-settings-changed',
  }
})

vi.mock('../src/lib/transport', () => ({
  apiGet: () => Promise.reject(new Error('offline in this test')),
  apiSend: () => Promise.reject(new Error('offline in this test')),
}))

function render() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return renderToString(
    React.createElement(QueryClientProvider, { client }, React.createElement(SleepTmrPage)),
  )
}

describe('/sleep-tmr chrome comes from the catalog', () => {
  it('paints its Arabic header and volume callout, never a raw key', () => {
    locale.value = 'ar'
    const html = render()
    expect(html).toContain(ar['s4.page.sleep-tmr.title'])
    expect(html).toContain(ar['s4.page.sleep-tmr.subtitle'])
    expect(html).toContain(ar['s4.page.sleep-tmr.volume.title'])
    expect(html).not.toContain('s4.page.sleep-tmr.')
  })

  it('paints the same chrome in English', () => {
    locale.value = 'en'
    const html = render()
    expect(html).toContain(en['s4.page.sleep-tmr.title'])
    expect(html).toContain(en['s4.page.sleep-tmr.volume.title'])
    expect(html).not.toContain('s4.page.sleep-tmr.')
  })
})
