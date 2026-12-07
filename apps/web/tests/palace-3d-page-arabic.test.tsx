/**
 * @file apps/web/tests/palace-3d-page-arabic.test.tsx
 * @description The /palace-3d page paints its own chrome from the catalog in both locales (#2457).
 *
 * The studio inside the page was keyed before the page around it was: in Arabic the reader got an
 * Arabic studio inside an English header. This renders the page itself and fails if any of the
 * chrome it prints is still a literal or a raw key.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import React from 'react'
import Palace3dPage from '../app/palace-3d/page'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/s4-page-chrome'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/s4-page-chrome.ar'
import { en as titlesEn } from '../../../packages/core/src/i18n/catalogs/lanes/s4-page-titles'
import { ar as titlesAr } from '../../../packages/core/src/i18n/catalogs/lanes/s4-page-titles.ar'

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
    React.createElement(QueryClientProvider, { client }, React.createElement(Palace3dPage)),
  )
}

describe('/palace-3d chrome comes from the catalog', () => {
  it('paints its Arabic header and states, never a raw key', () => {
    locale.value = 'ar'
    const html = render()
    expect(html).toContain(titlesAr['s4.page.palace-3d.title'])
    expect(html).toContain(titlesAr['s4.page.palace-3d.subtitle'])
    expect(html).toContain(ar['s4.page.palace-3d.viewMode.label'])
    expect(html).toContain(ar['s4.page.palace-3d.viewMode.studio'])
    expect(html).not.toContain('s4.page.palace-3d.')
  })

  it('paints the same chrome in English', () => {
    locale.value = 'en'
    const html = render()
    expect(html).toContain(titlesEn['s4.page.palace-3d.title'])
    expect(html).toContain(en['s4.page.palace-3d.viewMode.label'])
    expect(html).not.toContain('s4.page.palace-3d.')
  })
})
