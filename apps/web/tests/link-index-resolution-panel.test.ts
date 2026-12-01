import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LinkIndexPanelView } from '@/components/pages/LinkIndexPanel'

const base = {
  values: [],
  loading: false,
  error: null,
  notice: null,
  busy: false,
  onPrune: () => {},
  onRebuild: () => {},
}

const render = (over: Partial<Parameters<typeof LinkIndexPanelView>[0]> = {}) =>
  renderToStaticMarkup(React.createElement(LinkIndexPanelView, { ...base, ...over }))

describe('link index panel resolution', () => {
  it('shows how many rows resolved by each step', () => {
    const html = render({ resolution: { 'page-id': 3, alias: 1, none: 2 } })
    expect(html).toContain('How links resolved')
    expect(html).toContain('By page id: 3')
    expect(html).toContain('By alias: 1')
    expect(html).toContain('Unresolved: 2')
  })

  it('names the alias a rebuild reported as removed', () => {
    const html = render({
      repair: [{ key: 'index.resolve.alias-removed', params: { alias: 'Money' } }],
    })
    expect(html).toContain('The alias Money no longer exists')
  })

  it('shows neither block when there is nothing to report', () => {
    const html = render()
    expect(html).not.toContain('How links resolved')
    expect(html).not.toContain('Repairs this rebuild reported')
  })
})
