import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { HistoryPanelView, type HistoryRow } from '@/components/pages/HistoryPanel'

const row: HistoryRow = {
  version: 2,
  createdAt: Date.UTC(2026, 10, 30, 9),
  reason: 'save',
  kind: 'full',
  pinned: false,
  name: null,
  title: 'Page',
  bytes: 10,
}

const render = (over: { namingVersion?: number | null; nameDraft?: string } = {}) =>
  renderToStaticMarkup(
    React.createElement(HistoryPanelView, {
      versions: [row],
      newest: 2,
      namingVersion: over.namingVersion ?? null,
      nameDraft: over.nameDraft ?? '',
      onAskName: () => {},
      onNameDraft: () => {},
      onSaveName: () => {},
      onCancelName: () => {},
    }),
  )

describe('naming a version', () => {
  it('offers the pin action without a name field until it is asked for', () => {
    const html = render()
    expect(html).toContain('Pin')
    expect(html).not.toContain('Name this version')
  })

  it('shows the name field and its save action once the pin is asked for', () => {
    const html = render({ namingVersion: 2, nameDraft: 'before the rewrite' })
    expect(html).toContain('Name this version')
    expect(html).toContain('Save name')
    expect(html).toContain('before the rewrite')
  })

  it('keeps the name in the field the person typed', () => {
    const html = render({ namingVersion: 2, nameDraft: 'draft two' })
    expect(html).toContain('value="draft two"')
  })
})
