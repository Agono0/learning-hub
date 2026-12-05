import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { HistoryPanelView, type HistoryRow } from '@/components/pages/HistoryPanel'

const row = (version: number, createdAt: number): HistoryRow => ({
  version,
  createdAt,
  reason: 'save',
  kind: 'full',
  pinned: false,
  name: null,
  title: 'Page',
  bytes: 10,
})

const render = (over: { versions?: HistoryRow[]; hasMore?: boolean } = {}) =>
  renderToStaticMarkup(
    React.createElement(HistoryPanelView, {
      versions: over.versions ?? [
        row(3, Date.UTC(2026, 10, 30, 9)),
        row(2, Date.UTC(2026, 10, 29, 9)),
      ],
      newest: 3,
      hasMore: over.hasMore ?? false,
      onLoadMore: () => {},
    }),
  )

describe('history list paging and grouping', () => {
  it('groups versions under a day header with the count', () => {
    const html = render()
    expect(html).toContain('Nov 30, 2026')
    expect(html).toContain('Nov 29, 2026')
    expect(html).toContain('(1)')
  })

  it('puts both versions of one day under one header', () => {
    const html = render({
      versions: [row(2, Date.UTC(2026, 10, 30, 11)), row(1, Date.UTC(2026, 10, 30, 8))],
    })
    expect(html.match(/\(2\)/g) ?? []).toHaveLength(1)
  })

  it('offers Load more only when there is more', () => {
    expect(render({ hasMore: false })).not.toContain('Load more')
    expect(render({ hasMore: true })).toContain('Load more')
  })

  it('still labels the newest version as current', () => {
    expect(render()).toContain('Current')
  })
})
