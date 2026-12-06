/**
 * The fields that write a page's own footer line and header day live in PageIdentityPanel (the
 * spec's "page menu" is mounted nowhere). Rendered from the real component.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { IdentityView } from '../src/components/pages/PageIdentityPanel'

const page = { id: 'p1', icon: null, cover: null }
const noop = () => {}
const render = (extra: Record<string, unknown>) =>
  renderToStaticMarkup(
    React.createElement(IdentityView, {
      page,
      onPickIcon: noop,
      onPickCover: noop,
      locale: 'en',
      ...extra,
    }),
  )

describe('page identity panel carries the footer and header day fields', () => {
  it('shows a footer field holding the stored line and a date field holding the stored day', () => {
    const h = render({
      footer: 'Stored line',
      headerDate: '2026-12-03',
      onSaveFooter: noop,
      onSaveHeaderDate: noop,
    })
    expect(h).toContain('data-testid="identity-footer"')
    expect(h).toContain('data-footer-field')
    expect(h).toContain('value="Stored line"')
    expect(h).toContain('type="date"')
    expect(h).toContain('value="2026-12-03"')
  })
  it('shows neither field when nothing can save them', () => {
    const h = render({})
    expect(h).not.toContain('identity-footer')
    expect(h).not.toContain('type="date"')
  })
})

import { ScreenFooterLine, ScreenHeaderLine } from '../src/components/pages/PageLinesMount'

describe('the editing screen mounts the lines', () => {
  const header = (headerDate: string | null) =>
    renderToStaticMarkup(
      React.createElement(ScreenHeaderLine, { title: 'Handbook', headerDate, locale: 'en' }),
    )
  it('shows the header line only when a header day is set', () => {
    expect(header('2026-12-03')).toContain('data-page-header')
    expect(header(null)).not.toContain('data-page-header')
  })
  it('shows the footer line only when the page holds one', () => {
    const footer = (value: string | null) =>
      renderToStaticMarkup(React.createElement(ScreenFooterLine, { footer: value, locale: 'en' }))
    expect(footer('Closing note')).toContain('Closing note')
    expect(footer(null)).not.toContain('data-page-footer')
  })
})
