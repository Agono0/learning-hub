/**
 * WorldLedgerExport: the export button downloads the signed ledger through
 * apiDownload with a dated JSON name, and links to the paged coin history.
 * SSR render with the fetch pending (pattern from debate-page.test.ts); the
 * file-name helper is unit-tested directly.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  LEDGER_EXPORT_PATH,
  ledgerExportFileName,
  WorldLedgerExport,
} from '../src/components/world/WorldLedgerExport'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('WorldLedgerExport', () => {
  it('renders the export button and the coin history link', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    )
    const html = renderToString(React.createElement(WorldLedgerExport))
    expect(html).toContain('world-ledger-export')
    expect(html).toContain('Export JSON')
    expect(html).toContain('/world/coins')
  })

  it('targets the signed ledger route', () => {
    expect(LEDGER_EXPORT_PATH).toBe('/api/world/ledger')
  })

  it('names the download with the day, as dated JSON', () => {
    expect(ledgerExportFileName(new Date('2026-11-30T06:00:00.000Z'))).toBe(
      'study-coin-ledger-2026-11-30.json',
    )
  })
})
