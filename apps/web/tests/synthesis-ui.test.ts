/**
 * Cross topic pair suggestions (spec 05 KNW-207): the shared pages each pair names, the editable
 * context line, the dismiss action, and the one line caveat that a suggestion may be wrong.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SynthesisView, type SynthesisRow } from '../src/components/pages/SynthesisPanel'
import { copy } from './support/copy'

const row: SynthesisRow = {
  from: { id: 'p1', title: 'Garden' },
  to: { id: 'p2', title: 'Soil' },
  shared: [
    { id: 'p3', title: 'Water', fromType: 'supports', toType: null },
    { id: 'p4', title: 'Mulch', fromType: null, toType: null },
  ],
  sharedCount: 2,
}

const render = (props: Record<string, unknown> = {}) =>
  renderToStaticMarkup(React.createElement(SynthesisView, { rows: [row], total: 1, ...props }))

describe('synthesis panel', () => {
  it('states the caveat in one line', () => {
    expect(render()).toContain('These come from the shape of the graph, and one may be wrong.')
  })

  it('names both pages and how many pages they share', () => {
    const html = render()
    expect(html).toContain('Garden and Soil share 2 pages')
    expect(html).toContain('Shared: Water, Mulch')
  })

  it('offers an editable context line and both actions', () => {
    const html = render()
    expect(html).toContain('Why they connect')
    expect(html).toContain('Add the link')
    expect(html).toContain('Not this pair')
  })

  it('counts the pairs the list is showing', () => {
    expect(render({ total: 7 })).toContain(copy('synthesis.count', { count: 7 }))
  })

  it('says so when there is no pair', () => {
    expect(render({ rows: [], total: 0 })).toContain(
      'No pair from different topics shares neighbours right now.',
    )
  })

  it('says what happened after an accept or a dismiss', () => {
    expect(render({ done: 'Left out for 90 days.' })).toContain('Left out for 90 days.')
  })

  it('shows the error in an alert', () => {
    const html = render({ error: 'The suggestions could not be read.' })
    expect(html).toContain('role="alert"')
  })
})
