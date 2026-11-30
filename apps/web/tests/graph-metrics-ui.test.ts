/**
 * The graph metrics panel (spec 05 KNW-200 to KNW-204, KNW-207): the numbers, the topics, the
 * bridge pages, the bottlenecks, the pages with no links and the cross-topic pairs.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  GraphMetricsView,
  type GraphMetricsPayload,
} from '../src/components/pages/GraphMetricsPanel'

const base: GraphMetricsPayload = {
  metrics: {
    nodes: 12,
    linkedNodes: 9,
    connections: 11,
    links: 14,
    density: 0.3,
    averageClustering: 0.5,
    components: 2,
  },
  densityText: '0.30',
  clusters: {
    topics: [{ id: 'a', name: 'Garden', pages: 4 }],
    pairs: 1,
    singletons: 3,
  },
  bridges: [{ id: 'page-b', componentsAdded: 2 }],
  minPagesForBridges: 10,
  bottlenecks: [{ id: 'page-c', share: 0.42, rank: 1, title: 'Paths' }],
  orphans: [{ id: 'page-d', title: 'Lonely' }],
  brokenLinks: [{ id: 'page-e', title: 'Stale', count: 3 }],
  crossPairs: [{ a: 'Garden', b: 'Kitchen', shared: 2 }],
}

const render = (data: GraphMetricsPayload = base) =>
  renderToStaticMarkup(React.createElement(GraphMetricsView, { data }))

describe('graph metrics panel', () => {
  it('shows the counts and the two decimals of density', () => {
    const html = render()
    expect(html).toContain('12 pages, 9 with links')
    expect(html).toContain('11 connections over 14 links')
    expect(html).toContain('Density 0.30')
    expect(html).toContain('Clustering 50%')
    expect(html).toContain('2 separate groups')
  })

  it('names the topics and counts pairs and single pages', () => {
    const html = render()
    expect(html).toContain('Garden: 4 pages')
    expect(html).toContain('1 pairs')
    expect(html).toContain('3 pages on their own')
  })

  it('lists the bridge pages and the bottlenecks', () => {
    const html = render()
    expect(html).toContain('page-b: +2')
    expect(html).toContain('Paths: 42%')
  })

  it('says when the graph is too small for bridges', () => {
    expect(render({ ...base, bridges: { tooSmall: true } })).toContain(
      'Too few pages to look for bridge pages yet.',
    )
  })

  it('lists the pages with no links, the broken ones and the cross pairs', () => {
    const html = render()
    expect(html).toContain('Lonely')
    expect(html).toContain('Stale: 3')
    expect(html).toContain('Garden / Kitchen: 2')
  })

  it('says nothing is there yet when every list is empty', () => {
    const empty = render({
      ...base,
      clusters: { topics: [], pairs: 0, singletons: 0 },
      bridges: [],
      bottlenecks: [],
      orphans: [],
      brokenLinks: [],
      crossPairs: [],
    })
    expect(empty).toContain('Nothing here yet.')
  })
})
