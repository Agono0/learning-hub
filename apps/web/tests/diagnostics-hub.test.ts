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
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { describe, expect, it } from 'vitest'
import DiagnosticsPage from '../app/diagnostics/page'
import { ALL_NAV_ITEMS, navItemLabel } from '../src/components/nav'
import { measuredAtText } from '../src/lib/measurement-time'

const PAGES = [
  'diagnostics/page.tsx',
  'diagnostics/spec-honesty/page.tsx',
  'diagnostics/capacity/page.tsx',
] as const

/** Every `t('key')` call in a page source, in file order. */
function pageKeys(file: string): string[] {
  const src = readFileSync(join(APP_DIR, file), 'utf8')
  return [...src.matchAll(/\bt\('([^']+)'/g)].map((m) => m[1]!)
}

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
    // The verify-changed screen had no link anywhere; the hub is where it is reached.
    expect(html).toContain('href="/diagnostics/verify"')
    expect(html).toContain(en.t('diagnostics.verify.title'))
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
    ).toContain('1 duplicate id,')
  })

  it('translates every string the three pages render, in both languages', () => {
    for (const file of PAGES) {
      const keys = pageKeys(file)
      expect(keys.length, `${file} renders no translated string`).toBeGreaterThan(2)
      for (const key of keys) {
        expect(en.has(key), `${file}: ${key} missing in English`).toBe(true)
        expect(ar.has(key), `${file}: ${key} missing in Arabic`).toBe(true)
        expect(ar.t(key), `${file}: ${key} is the same in both languages`).not.toBe(en.t(key))
      }
    }
  })

  it('leaves no English prose hardcoded in the three pages', () => {
    // The words these screens used before the copy moved into the catalog. A page that grows one of
    // them back is showing English under an Arabic interface, which is what this change fixed.
    const formerLiterals = [
      'Dangling citations',
      'Ids defined twice',
      'Headers without a pin',
      'Growth flags',
      'Limits and budgets',
      'Storage budgets',
      'Backlog alert',
      'Tables measured',
      'Not reported by statistics',
    ]
    for (const file of PAGES) {
      const src = readFileSync(join(APP_DIR, file), 'utf8')
      for (const literal of formerLiterals) {
        expect(src.includes(literal), `${file} hardcodes "${literal}"`).toBe(false)
      }
    }
  })

  it('agrees with the counted noun in Arabic, which is where a bare number reads wrong', () => {
    const when = ar.t('diagnostics.hub.when.justNow')
    const one = ar.t('diagnostics.hub.summary.specHonesty', {
      dangling: 1104,
      duplicates: 1,
      when,
      commit: 'abc1234',
    })
    // 1104 selects the "few" form and 1 the singular: both were plain text before this.
    expect(one).toContain('إحالات معلقة')
    expect(one).toContain('معرّف واحد مكرر')
    const three = ar.t('diagnostics.hub.summary.specHonesty', {
      dangling: 3,
      duplicates: 3,
      when,
      commit: 'abc1234',
    })
    // Every count in the sentence arrives as an isolated run. The marks are the product's, so the
    // assertion strips them and compares the words.
    expect(stripIsolates(three)).toContain('3 إحالات معلقة')
    expect(stripIsolates(three)).toContain('3 معرّفات مكررة')
    const tables = ar.t('diagnostics.hub.summary.capacity', { tables: 3, growing: 1, when })
    expect(stripIsolates(tables)).toContain('3 جداول')
    expect(tables).toContain('واحد في نمو')
  })

  it('writes the measured instant in the reader order, not as an ISO string', () => {
    const iso = '2026-12-02T02:20:00.000Z'
    const enBadge = en.t('diagnostics.common.measured', { at: measuredAtText('en', iso) })
    const arBadge = ar.t('diagnostics.common.measured', { at: measuredAtText('ar', iso) })
    // English: a named month, and the zone spelled out rather than left to the reader's offset.
    expect(enBadge).toContain('Dec')
    expect(enBadge).toContain('UTC')
    expect(enBadge).not.toContain('T02:20')
    // Arabic: the month and the clock are the reader's, the digits stay Latin (spec 13.11),
    // and the zone is still explicit.
    expect(arBadge).toContain('ديسمبر')
    expect(arBadge).toContain('UTC')
    expect(arBadge).toContain('02:20')
    expect(arBadge).not.toMatch(/[\u0660-\u0669]/)
    expect(arBadge).not.toBe(enBadge)
    // A value that is not a date comes back untouched rather than as "Invalid Date".
    expect(measuredAtText('en', 'not a date')).toBe('not a date')
  })

  it('reaches the hub from the navigation, in the reader language, at a page that exists', () => {
    const item = ALL_NAV_ITEMS.find((i) => i.href === '/diagnostics')
    expect(item, 'no navigation entry for /diagnostics').toBeDefined()
    expect(existsSync(join(APP_DIR, 'diagnostics', 'page.tsx'))).toBe(true)
    expect(navItemLabel(item!, en.t)).toBe('Diagnostics')
    expect(navItemLabel(item!, ar.t)).toBe('التشخيص')
  })
})
