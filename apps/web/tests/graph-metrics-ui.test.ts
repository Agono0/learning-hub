/**
 * The graph metrics panel (spec 05 KNW-200 to KNW-204, KNW-207): the numbers, the topics, the
 * bridge pages, the bottlenecks, the pages with no links and the cross-topic pairs.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  GraphMetricsView,
  GraphReportView,
  type GraphMetricsPayload,
  type GraphReport,
} from '../src/components/pages/GraphMetricsPanel'
import { copy } from './support/copy'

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
    expect(html).toContain(copy('metrics.singletons', { count: 3 }))
  })

  it('states the bridge and bottleneck definitions in one line each', () => {
    const html = render()
    expect(html).toContain(
      'A bridge page is one whose removal splits the graph into more separate groups.',
    )
    expect(html).toContain(
      'Ranked by the share of shortest paths between other pages that run through the page.',
    )
  })

  it('lists the bridge pages and the bottlenecks with the measure that placed each row', () => {
    const html = render()
    expect(html).toContain('page-b')
    expect(html).toContain('removal adds 2 groups')
    expect(html).toContain(copy('metrics.bottleneck-row', { rank: 1, share: '42%' }))
  })

  it('opens a row as a page when the panel can open pages', () => {
    const html = renderToStaticMarkup(
      React.createElement(GraphMetricsView, { data: base, onOpenPage: () => {} }),
    )
    expect(html).toContain('Open')
  })

  it('says when the graph is too small for bridges and names the size it needs', () => {
    expect(render({ ...base, bridges: { tooSmall: true } })).toContain(
      'Bridge pages need at least 10 pages in the graph.',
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

describe('graph report view', () => {
  const report = (over: Partial<GraphReport> = {}): GraphReport => ({
    kind: 'orphans',
    rows: [{ id: 'page-d', title: 'Lonely', count: 0 }],
    total: 1,
    capped: false,
    ...over,
  })

  it('lists the rows of a report', () => {
    const html = renderToStaticMarkup(React.createElement(GraphReportView, { report: report() }))
    expect(html).toContain('Pages with no links')
    expect(html).toContain('Lonely')
    expect(html).toContain('Close the report')
  })

  it('shows the pair rows with the shared count', () => {
    const html = renderToStaticMarkup(
      React.createElement(GraphReportView, {
        report: report({
          kind: 'pairs',
          rows: [{ id: 'a', title: 'Garden', otherId: 'b', otherTitle: 'Kitchen', count: 2 }],
        }),
      }),
    )
    expect(html).toContain('Garden and Kitchen share 2 neighbours')
  })

  it('says when a report is capped and when it needs a bigger graph', () => {
    const capped = renderToStaticMarkup(
      React.createElement(GraphReportView, { report: report({ capped: true, total: 40 }) }),
    )
    expect(capped).toContain(copy('diagnostics.common.showingFirst', { shown: 1, total: 40 }))
    const small = renderToStaticMarkup(
      React.createElement(GraphReportView, {
        report: report({ kind: 'bridges', rows: [], total: 0, tooSmall: true, minPages: 10 }),
      }),
    )
    expect(small).toContain(copy('report.too-small', { min: 10 }))
  })

  it('says when a report is empty', () => {
    const html = renderToStaticMarkup(
      React.createElement(GraphReportView, { report: report({ rows: [], total: 0 }) }),
    )
    expect(html).toContain('Nothing in this report.')
  })

  it('offers the four reports as buttons', () => {
    const html = render()
    expect(html).toContain('Bridge pages')
    expect(html).toContain('Pairs to link')
    expect(html).toContain('Broken links')
  })
})
