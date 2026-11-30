import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LinkIndexPanelView } from '@/components/pages/LinkIndexPanel'

const render = (over: { rebuildLine?: string | null; busy?: boolean } = {}) =>
  renderToStaticMarkup(
    React.createElement(LinkIndexPanelView, {
      values: [{ key: 'diagnostics.rows', value: 4, unavailable: false, measuredAt: 1 }],
      loading: false,
      error: null,
      notice: null,
      busy: over.busy ?? false,
      onPrune: () => {},
      onRebuild: () => {},
      rebuildLine: over.rebuildLine ?? null,
    }),
  )

describe('link index panel', () => {
  it('offers the rebuild action beside the prune action', () => {
    const html = render()
    expect(html).toContain('Rebuild the index')
    expect(html).toContain('Remove rows for deleted pages')
  })

  it('disables both actions while one is running', () => {
    const html = render({ busy: true })
    expect(html).toContain('disabled=""')
  })

  it('shows the rebuild line when there is one', () => {
    const html = render({ rebuildLine: 'Built 2 pages: 2 changed, 0 skipped, 0 failed, 3 rows.' })
    expect(html).toContain('Built 2 pages')
  })

  it('does not show a rebuild line before a rebuild runs', () => {
    const html = render()
    expect(html).not.toContain('Built 2 pages')
  })
})
