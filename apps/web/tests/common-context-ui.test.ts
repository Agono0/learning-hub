/**
 * The pair panel (spec 05 KNW-203): the pages that link to both with their types, the shared tags,
 * and a bridge suggestion that carries an accept action. A pair that shares nothing names both
 * pages instead of showing a zero table.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CommonContextView, type PairView } from '../src/components/pages/CommonContextPanel'
import { copy } from './support/copy'

const pages = [
  { id: 'p1', title: 'Garden' },
  { id: 'p2', title: 'Soil' },
  { id: 'p3', title: 'Water' },
]

const view: PairView = {
  from: { id: 'p1', title: 'Garden' },
  to: { id: 'p2', title: 'Soil' },
  neighbours: {
    rows: [
      { id: 'p3', title: 'Water', fromType: 'supports', toType: 'supports', strongBridge: true },
      { id: 'p4', title: 'Mulch', fromType: null, toType: 'prereq', strongBridge: false },
    ],
    total: 2,
  },
  tags: {
    rows: [
      { key: 'garden', label: 'Garden' },
      { key: 'مذاكرة', label: 'مذاكرة' },
    ],
    total: 2,
  },
  bridges: [{ id: 'p5', title: 'Compost', linksTo: 'from', sharedNeighbours: 2, clusterSize: 4 }],
}

const render = (props: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    React.createElement(CommonContextView, { pages, from: 'p1', to: 'p2', view, ...props }),
  )

describe('common context panel', () => {
  it('counts the pages that link to both and names each one', () => {
    const html = render()
    expect(html).toContain(copy('graph.common.neighbours.count', { count: 2 }))
    expect(html).toContain('Water')
    expect(html).toContain('Mulch')
  })

  it('shows the type to each side and marks a strong bridge', () => {
    const html = render()
    expect(html).toContain('supports from Garden')
    expect(html).toContain('No type set from Garden')
    expect(html).toContain('Same link type on both sides')
  })

  it('lists the shared tags with their own direction', () => {
    const html = render()
    expect(html).toContain('2 shared tags')
    expect(html).toContain('dir="auto"')
    expect(html).toContain('مذاكرة')
  })

  it('offers the bridge as a suggestion with an accept button', () => {
    const html = render()
    expect(html).toContain('Compost links to Garden and already reaches 2 pages of the other side.')
    expect(html).toContain('Add the missing link')
  })

  it('names both pages when nothing is shared', () => {
    const html = render({
      view: {
        ...view,
        neighbours: { rows: [], total: 0 },
        tags: { rows: [], total: 0 },
        bridges: [],
      },
    })
    expect(html).toContain('Garden and Soil share no page that links to both.')
    expect(html).toContain('No shared tags.')
    expect(html).toContain('No page would bridge them right now.')
  })

  it('says which bridge link was added', () => {
    expect(render({ accepted: 'Compost' })).toContain('Added the link from Compost.')
  })

  it('disables the find button until both ends are picked', () => {
    expect(render({ view: null, from: '' })).toContain('disabled=""')
    expect(render({ view: null })).not.toContain('disabled=""')
  })

  it('shows the error in an alert', () => {
    const html = render({ view: null, error: 'The pair could not be read.' })
    expect(html).toContain('role="alert"')
  })
})
