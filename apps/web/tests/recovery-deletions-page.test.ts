/**
 * The deletion log page (HIS-073): smoke-render through renderToStaticMarkup (node env, the
 * editor-renderers pattern). Rows show type, title, time and restorability, never content, and
 * titles carry dir="auto" so Arabic reads right-to-left.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import DeletionLogPage from '../app/settings/deletions/page'

const rows = [
  {
    id: 'r2',
    itemType: 'deck',
    itemId: '9',
    title: 'Old chemistry deck',
    deletedAt: Date.UTC(2026, 10, 15, 12, 0, 0),
    trashEntryId: null,
    permanent: true,
  },
  {
    id: 'r1',
    itemType: 'page',
    itemId: 'p1',
    title: 'ملاحظات الكم',
    deletedAt: Date.UTC(2026, 10, 14, 12, 0, 0),
    trashEntryId: 'p1',
    permanent: false,
  },
]

function client(data: { ok: boolean; deletions: unknown[] } | undefined) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  if (data) qc.setQueryData(['deletion-log', ''], data)
  return qc
}

function render(qc: QueryClient): string {
  return renderToStaticMarkup(
    React.createElement(QueryClientProvider, { client: qc }, React.createElement(DeletionLogPage)),
  )
}

describe('DeletionLogPage', () => {
  it('renders the loading state', () => {
    const html = render(client(undefined))
    expect(html).toContain('Deletion log')
    expect(html).toContain('aria-busy="true"')
  })

  it('renders rows with restorability badges and dir=auto titles', () => {
    const html = render(client({ ok: true, deletions: rows }))
    expect(html).toContain('ملاحظات الكم')
    expect(html).toContain('dir="auto"')
    expect(html).toContain('Restorable')
    expect(html).toContain('Deleted permanently')
    expect(html).toContain('Deck')
    expect(html).toContain('Page')
    // Never an item id or content on the page.
    expect(html).not.toContain('p1')
  })

  it('renders the empty state', () => {
    const html = render(client({ ok: true, deletions: [] }))
    expect(html).toContain('Nothing deleted')
  })

  it('reports a refused read instead of an empty log', () => {
    // The payload's `ok` is the server's answer about the read. A refused read has no rows, so a
    // page that branches on the row count first tells the reader "Nothing deleted", which is a
    // statement about their data that the server never made.
    const html = render(client({ ok: false, deletions: [] }))
    expect(html).toContain('The deletion log could not be listed')
    expect(html).not.toContain('Nothing deleted')
  })

  it('links the CSV export', () => {
    const html = render(client({ ok: true, deletions: rows }))
    expect(html).toContain('Export CSV')
  })
})
