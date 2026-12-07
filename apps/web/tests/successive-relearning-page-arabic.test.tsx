/**
 * @file apps/web/tests/successive-relearning-page-arabic.test.tsx
 * @description The /successive-relearning page is the regression case for the page tranche (#2457).
 *
 * This page was already keyed before the tranche started. It is the one page that can prove the
 * shape of the other three is right: same lane, same render, same assertions - so if the test
 * passes here and fails there, the fault is in the page, not in the test.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import React from 'react'
import SuccessiveRelearningPage from '../app/successive-relearning/page'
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
    React.createElement(QueryClientProvider, { client }, React.createElement(SuccessiveRelearningPage)),
  )
}

describe('/successive-relearning chrome comes from the catalog', () => {
  it('paints its Arabic header and never a raw key', () => {
    locale.value = 'ar'
    const html = render()
    expect(html).toContain(titlesAr['s4.page.successive-relearning.title'])
    expect(html).toContain(titlesAr['s4.page.successive-relearning.subtitle'])
    expect(html).not.toContain('s4.page.successive-relearning.')
  })

  it('paints the same header in English, so the two locales are not the same string', () => {
    locale.value = 'en'
    const html = render()
    expect(html).toContain(titlesEn['s4.page.successive-relearning.title'])
    expect(titlesEn['s4.page.successive-relearning.title']).not.toBe(
      titlesAr['s4.page.successive-relearning.title'],
    )
  })
})
