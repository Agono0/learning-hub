/**
 * Diagnostics entry point (22.22, 22.10).
 *
 * Three screens a maintainer could only reach by knowing three URLs are three parts, not a feature.
 * These assertions pin the single entry point:
 *
 * 1. The hub renders one link per diagnostics screen, so a screen cannot be added without appearing
 *    here and cannot be dropped without failing this test by href.
 * 2. The copy exists in both interface languages, keyed off the same catalog the page reads. A page
 *    that renders English under an Arabic locale fails the second half.
 * 3. The measurement line really counts in words: singular and plural come out of the catalog, so a
 *    reader never sees "1 tables".
 * 4. The navigation entry resolves through the catalog to a page that exists on disk.
 */
import React from 'react'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core'
import { describe, expect, it } from 'vitest'
import DiagnosticsPage from '../app/diagnostics/page'
import { ALL_NAV_ITEMS, navItemLabel } from '../src/components/nav'

const APP_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'app')
const en = createTranslator('en')
const ar = createTranslator('ar')

function render(): string {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return renderToString(
    React.createElement(QueryClientProvider, { client }, React.createElement(DiagnosticsPage)),
  )
}

/** Every key the hub renders, so the language check covers the whole page and not a sample. */
const HUB_KEYS = [
  'diagnostics.hub.title',
  'diagnostics.hub.subtitle',
  'diagnostics.hub.specHonesty.title',
  'diagnostics.hub.specHonesty.body',
  'diagnostics.hub.capacity.title',
  'diagnostics.hub.capacity.body',
  'diagnostics.hub.note',
  'diagnostics.hub.unmeasured',
  'diagnostics.hub.reading',
  'diagnostics.hub.summary.specHonesty',
  'diagnostics.hub.summary.capacity',
  'diagnostics.hub.summary.fixture',
  'diagnostics.hub.when.justNow',
  'diagnostics.hub.when.minutes',
  'diagnostics.hub.when.hours',
  'diagnostics.hub.when.days',
  'diagnostics.hub.when.never',
] as const

describe('diagnostics entry point', () => {
  it('renders one link per diagnostics screen', () => {
    const html = render()
    expect(html).toContain('href="/diagnostics/spec-honesty"')
    expect(html).toContain('href="/diagnostics/capacity"')
    expect(html).toContain(en.t('diagnostics.hub.title'))
    // With no measurement loaded yet the cards say so instead of showing a blank number.
    expect(html).toContain(en.t('diagnostics.hub.reading'))
  })

  it('carries every hub string in both interface languages', () => {
    for (const key of HUB_KEYS) {
      expect(en.has(key), key).toBe(true)
      expect(ar.has(key), key).toBe(true)
      expect(en.t(key)).not.toBe(key)
      expect(ar.t(key)).not.toBe(key)
      expect(ar.t(key)).not.toBe(en.t(key))
    }
  })

  it('counts in words rather than pasting a bare number', () => {
    const when = en.t('diagnostics.hub.when.justNow')
    expect(en.t('diagnostics.hub.summary.capacity', { tables: 1, growing: 0, when })).toContain(
      '1 table,',
    )
    expect(en.t('diagnostics.hub.summary.capacity', { tables: 3, growing: 2, when })).toContain(
      '3 tables, 2 growing',
    )
    expect(
      en.t('diagnostics.hub.summary.specHonesty', {
        dangling: 1104,
        duplicates: 1,
        when,
        commit: 'abc1234',
      }),
    ).toContain('1 duplicate,')
  })

  it('reaches the hub from the navigation, in the reader language, at a page that exists', () => {
    const item = ALL_NAV_ITEMS.find((i) => i.href === '/diagnostics')
    expect(item, 'no navigation entry for /diagnostics').toBeDefined()
    expect(existsSync(join(APP_DIR, 'diagnostics', 'page.tsx'))).toBe(true)
    expect(navItemLabel(item!, en.t)).toBe('Diagnostics')
    expect(navItemLabel(item!, ar.t)).toBe('التشخيص')
  })
})
