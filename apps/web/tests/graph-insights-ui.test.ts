/**
 * The graph insight cards panel as it renders (spec 05 KNW-208 to KNW-210): the small workspace
 * note, a card with its number and one action and one dismiss, quiet mode, the empty state, and
 * the two export buttons.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { InsightCard } from '@learning-hub/core/knowledge-graph/insights'
import { GraphInsightsPanelView } from '../src/components/pages/GraphInsightsPanel'
import { copy } from './support/copy'

const noop = () => {}
const card = (over: Partial<InsightCard> = {}): InsightCard => ({
  type: 'broken-link',
  workspaceId: 'w1',
  pageId: 'p1',
  reportRoute: 'graph/broken-links',
  textKey: 'insight.broken-link',
  number: 2,
  numberKey: 'insight.broken-link.number',
  actionKey: 'insight.action.open-repair',
  surface: 'page-panel',
  stale: false,
  computedAt: 1_800_000_000_000,
  params: { title: 'Notes', number: 2 },
  ...over,
})

const render = (props: Partial<React.ComponentProps<typeof GraphInsightsPanelView>> = {}) =>
  renderToStaticMarkup(
    React.createElement(GraphInsightsPanelView, {
      cards: [card()],
      pageCount: 12,
      onDismiss: noop,
      onToggleQuiet: noop,
      onExport: noop,
      ...props,
    }),
  )

describe('graph insights panel', () => {
  it('shows a card with its number, one action and one dismiss', () => {
    const html = render()
    expect(html).toContain('Notes has links to pages that do not exist.')
    expect(html).toContain('2 broken links')
    expect(html).toContain('Repair links')
    expect(html).toContain('Dismiss')
    expect(html).toContain('Export CSV')
    expect(html).toContain('Export Markdown')
  })

  it('hides cards under ten pages and says when they start', () => {
    const html = render({ pageCount: 4, cards: [] })
    expect(html).toContain(copy('graph.insights.min-pages', { min: 10 }))
    expect(html).not.toContain('Dismiss')
  })

  it('turns the list off in quiet mode', () => {
    const html = render({ quietMode: true })
    expect(html).toContain('Cards are off while quiet mode is on.')
    expect(html).toContain('aria-pressed="true"')
  })

  it('says when there is nothing to show', () => {
    expect(render({ cards: [] })).toContain('No insight cards for this graph right now.')
  })

  it('marks a stale card with the time it was computed', () => {
    const html = render({ cards: [card({ stale: true })] })
    expect(html).toContain('Computed 1800000000000')
  })

  it('keeps a bridge card readable with both link counts', () => {
    const html = render({
      cards: [
        card({
          type: 'bridge-page',
          textKey: 'insight.bridge-page',
          numberKey: 'insight.bridge-page.number',
          actionKey: 'insight.action.open-report',
          number: 9,
          params: { title: 'Hub', in: 6, out: 3, number: 9 },
        }),
      ],
    })
    expect(html).toContain('Hub bridges parts of the graph.')
    expect(html).toContain(copy('insight.bridge-page.number', { in: 6, out: 3 }))
  })
})
