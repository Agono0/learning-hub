import { describe, expect, it } from 'vitest'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  LegacyScanPanel,
  type LegacyScanPanelProps,
} from '../src/components/backup/LegacyScanPanel'
import { LEGACY_SCAN_STRINGS } from '../src/components/backup/legacy-scan-strings'

const html = (locale: 'en' | 'ar', over: Partial<LegacyScanPanelProps> = {}) =>
  renderToStaticMarkup(
    React.createElement(LegacyScanPanel, {
      locale,
      cloud: { state: 'treat_as_exposed', lastSyncedAt: '2026-11-01T00:00:00.000Z' },
      file: { status: 'flagged', flaggedTables: 2, flaggedRows: 3 },
      onPick: () => {},
      ...over,
    }),
  )

describe('legacy scan panel', () => {
  it('has the same keys in English and Arabic', () => {
    expect(Object.keys(LEGACY_SCAN_STRINGS.ar).sort()).toEqual(
      Object.keys(LEGACY_SCAN_STRINGS.en).sort(),
    )
  })
  it.each(['en', 'ar'] as const)(
    'renders the flagged file and the cloud state in %s, no raw key',
    (locale) => {
      const out = html(locale)
      expect(out).toContain(`dir="${locale === 'ar' ? 'rtl' : 'ltr'}"`)
      expect(out).toContain(LEGACY_SCAN_STRINGS[locale].treat_as_exposed)
      expect(out).toMatch(/data-status="flagged"/)
      expect(out).not.toMatch(/\{(n|tables|rows|when)\}/)
      // the counts are filled in
      expect(out).toContain('2')
      expect(out).toContain('3')
    },
  )
  it.each(['en', 'ar'] as const)(
    'prints the cloud copy moment as a date, not the stored ISO string in %s',
    (locale) => {
      // Issue #2362: `{s.lastSynced} {lastSyncedAt}` put `2026-11-01T00:00:00.000Z` on the screen.
      const out = html(locale)
      expect(out).not.toContain('2026-11-01T00:00:00.000Z')
      expect(out).toContain(LEGACY_SCAN_STRINGS[locale].lastSynced)
      expect(out).toContain('2026')
    },
  )

  it('shows one message per file status and per cloud state', () => {
    for (const status of ['clean', 'encrypted', 'unreadable'] as const) {
      expect(html('en', { file: { status, flaggedTables: 0, flaggedRows: 0 } })).toContain(
        LEGACY_SCAN_STRINGS.en[status]!,
      )
    }
    for (const state of [
      'not_configured',
      'never_synced',
      'protected',
      'treat_as_exposed',
    ] as const) {
      expect(html('ar', { cloud: { state, lastSyncedAt: null } })).toContain(
        LEGACY_SCAN_STRINGS.ar[state]!,
      )
    }
  })
  it('shows loading, errors and the busy label', () => {
    expect(html('en', { cloud: null, file: null })).toContain(LEGACY_SCAN_STRINGS.en.cloudLoading)
    expect(html('en', { cloud: null, cloudError: true })).toContain(
      LEGACY_SCAN_STRINGS.en.cloudFailed,
    )
    expect(html('ar', { fileError: true, file: null })).toContain(LEGACY_SCAN_STRINGS.ar.fileFailed)
    expect(html('en', { busy: true })).toContain(LEGACY_SCAN_STRINGS.en.checking)
  })
  it('names no table, key or column anywhere in the words', () => {
    const all = JSON.stringify(LEGACY_SCAN_STRINGS)
    expect(all).not.toMatch(/user_sessions|api_keys|install_secrets|owner_|token_hash|_hash/)
  })
  it('writes the markup for the headless render when asked', () => {
    const dir = process.env.SCAN_HTML_OUT
    if (!dir) return
    mkdirSync(dir, { recursive: true })
    for (const locale of ['en', 'ar'] as const)
      writeFileSync(join(dir, `${locale}.html`), html(locale))
  })
})
