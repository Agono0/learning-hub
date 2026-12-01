/**
 * SyncDiagnosticsPanel (HIS-049): smoke-render through renderToStaticMarkup (node env, the
 * editor-renderers pattern). The report UI shows status, counts and errors, never content.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SyncDiagnosticsPanel } from '../src/components/SyncDiagnosticsPanel'

const diagnostics = {
  generatedAt: '2026-03-03T10:00:00.000Z',
  provider: 'dropbox',
  encryptionEnabled: true,
  keyVersion: 1,
  revision: 'rev-abc-123',
  lastSyncedAt: '2026-03-02T10:00:00.000Z',
  status: {
    state: 'error' as const,
    lastAttemptAt: '2026-03-03T09:00:00.000Z',
    lastAttemptAction: 'sync',
    lastSuccessAt: '2026-03-02T10:00:00.000Z',
    lastError: { at: '2026-03-03T09:00:00.000Z', code: 'network', message: 'fetch failed' },
    keyVersion: 1,
    encryptionEnabled: true,
    provider: 'dropbox',
    recentErrors: [{ at: '2026-03-03T09:00:00.000Z', code: 'network', message: 'fetch failed' }],
  },
  pendingChanges: 3,
  lastPush: { at: '2026-03-02T10:00:00.000Z', payloadBytes: 2048, tables: { cards: 10 } },
  lastMerge: {
    id: 'r1',
    at: Date.UTC(2026, 2, 2),
    source: 'cloud-sync',
    ok: true,
    tablesProcessed: 1,
    inserted: 4,
    updated: 2,
    tombstoned: 1,
    rescheduledCards: 0,
    error: null,
    details: [
      { table: 'cards', inserted: 4, updated: 2, tombstoned: 1, conflicts: 1, durationMs: 3 },
    ],
  },
  mergeTotals: { reports: 1, failures: 0, conflicts: 1 },
}

function client(withData: boolean) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  if (withData) qc.setQueryData(['sync-diagnostics'], { ok: true, diagnostics })
  return qc
}

function render(qc: QueryClient): string {
  return renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: qc },
      React.createElement(SyncDiagnosticsPanel),
    ),
  )
}

describe('SyncDiagnosticsPanel', () => {
  it('renders the loading state behind the disclosure', () => {
    const html = render(client(false))
    expect(html).toContain('Sync diagnostics')
    expect(html).toContain('aria-busy="true"')
  })

  it('renders status, counts, errors and the per-table breakdown, never content fields', () => {
    const html = render(client(true))
    expect(html).toContain('Last sync failed')
    expect(html).toContain('network')
    expect(html).toContain('fetch failed')
    expect(html).toContain('rev-abc-123')
    expect(html).toContain('2.0 KB')
    expect(html).toContain('Per-table counts')
    expect(html).toContain('cards')
    expect(html).toContain('Copy as JSON')
    expect(html).toContain('Save to file')
    // The error branch is not shown when the report loaded.
    expect(html).not.toContain('Could not load the diagnostics report.')
  })

  it('marks the report region for assistive tech', () => {
    const html = render(client(true))
    expect(html).toContain('aria-label="Sync diagnostics"')
    expect(html).toContain('aria-label="Status"')
    expect(html).toContain('aria-label="Recent errors"')
  })
})
