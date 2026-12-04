/** KNW-182 in the panel: inverse words, the mutual badge, and the warnings said in words. */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { RelationsView, type RelationViewRow } from '../src/components/pages/RelationsPanel'

const row = (over: Partial<RelationViewRow> = {}): RelationViewRow => ({
  pageId: 'a',
  otherId: 'b',
  otherTitle: 'Beta',
  type: 'supports',
  direction: 'in',
  labelKey: 'link.inverse.supports',
  fallback: 'supported by',
  mutual: false,
  warning: null,
  cycle: false,
  ...over,
})
const render = (rows: RelationViewRow[]) =>
  renderToStaticMarkup(React.createElement(RelationsView, { rows }))

describe('relations panel', () => {
  it('says there are none', () => {
    expect(render([])).toContain('No typed relations on this page yet.')
  })
  it('shows the inverse word and the other page title', () => {
    const html = render([row()])
    expect(html).toContain('supported by')
    expect(html).toContain('Beta')
  })
  it('says mutual, contradiction and loop in words', () => {
    const html = render([row({ mutual: true, warning: 'contradiction', cycle: true })])
    expect(html).toContain('Mutual')
    expect(html).toContain('These two notes disagree')
    expect(html).toContain('This prerequisite loops')
  })
  it('names an untitled page', () => {
    expect(render([row({ otherTitle: null })])).toContain('Untitled page')
  })
})
