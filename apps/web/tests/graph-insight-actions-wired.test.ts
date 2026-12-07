/**
 * The graph insight cards' one action goes somewhere real (spec 05 KNW-208, KNW-1032).
 *
 * Each card carried an action button with no handler: "Open report", "Open the pair" and "Repair
 * links" were all clicks that did nothing, on a panel whose other controls (dismiss, quiet mode,
 * both exports) worked. The three destinations already existed in the app, so nothing here rebuilds
 * them: a report opens in the graph metrics panel, a pair opens in the common context panel, and the
 * repair is a link to the link index in developer settings.
 *
 * The render cases assert the markup the panel produces. The source cases assert the wiring the
 * markup cannot show, because these tests render to a string with no event loop: that the action
 * carries an `onClick`, that the page hands the panels the requests, and that each panel reads the
 * request it is given and brings itself into view.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { InsightCard } from '@learning-hub/core/knowledge-graph/insights'
import { GraphInsightsPanelView } from '../src/components/pages/GraphInsightsPanel'

const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel: string): string => readFileSync(join(WEB, rel), 'utf8')

const noop = () => {}

const card = (over: Partial<InsightCard> = {}): InsightCard => ({
  type: 'bridge-page',
  workspaceId: 'w1',
  pageId: 'p1',
  reportRoute: 'graph/bridges',
  textKey: 'insight.bridge-page',
  number: 9,
  numberKey: 'insight.bridge-page.number',
  actionKey: 'insight.action.open-report',
  surface: 'page-panel',
  stale: false,
  computedAt: 1_800_000_000_000,
  params: { title: 'Hub', in: 6, out: 3, number: 9 },
  ...over,
})

const render = (cards: InsightCard[]) =>
  renderToStaticMarkup(
    React.createElement(GraphInsightsPanelView, {
      cards,
      pageCount: 12,
      onDismiss: noop,
      onToggleQuiet: noop,
      onExport: noop,
      onAction: noop,
    }),
  )

describe('a graph insight card action', () => {
  it('renders a report action as a button that can be clicked', () => {
    const html = render([card()])
    expect(html).toMatch(/<button[^>]*>Open report<\/button>/)
    // A button, not a link: the report opens on this page, in the metrics panel.
    expect(html).not.toContain('href="/settings/developer"')
  })

  it('renders the repair action as a link to the link index in developer settings', () => {
    const html = render([
      card({
        type: 'broken-link',
        reportRoute: 'graph/broken-links',
        textKey: 'insight.broken-link',
        numberKey: 'insight.broken-link.number',
        actionKey: 'insight.action.open-repair',
        params: { title: 'Notes', number: 2 },
      }),
    ])
    expect(html).toMatch(/<a[^>]*href="\/settings\/developer"[^>]*>Repair links<\/a>/)
  })

  it('renders the pair action as a button, with the dismiss beside it', () => {
    const html = render([
      card({
        type: 'pair-to-connect',
        reportRoute: 'graph/pairs',
        textKey: 'insight.pair-to-connect',
        numberKey: 'insight.pair-to-connect.number',
        actionKey: 'insight.action.open-pair',
        params: { other: 'p2', number: 4 },
      }),
    ])
    expect(html).toContain('Open the pair')
    expect(html).toContain('Dismiss')
  })
})

describe('the wiring behind those actions', () => {
  it('gives the action button a handler and the view an onAction', () => {
    const panel = read('src/components/pages/GraphInsightsPanel.tsx')
    expect(panel).toContain('onClick={() => onAction?.(card)}')
    expect(panel).toContain('onAction?: (card: InsightCard) => void')
    // The wrapper the app mounts has to pass it through, or the view's handler has nowhere to go.
    expect(panel).toContain('onAction={onAction}')
  })

  it('hands the panels their requests from the page, and maps a card to its report', () => {
    const page = read('src/components/pages/PageWorkspace.tsx')
    expect(page).toContain('onAction={openInsightAction}')
    expect(page).toContain('requestedReport={insightReport}')
    expect(page).toContain('pair={insightPair}')
    // Every report route the insights route emits has a kind in the metrics panel.
    for (const route of ['graph/bridges', 'graph/orphans', 'graph/pairs', 'graph/broken-links']) {
      expect(page).toContain(`'${route}'`)
    }
  })

  it('opens the requested report and brings it into view', () => {
    const metrics = read('src/components/pages/GraphMetricsPanel.tsx')
    expect(metrics).toContain('requestedReport?: { kind: GraphReportKind; at: number } | null')
    expect(metrics).toContain('void openReport(requestedReport.kind)')
    expect(metrics).toContain('data-testid="graph-report"')
    expect(metrics).toContain('[data-testid="graph-report"]')
  })

  it('reads the requested pair and brings the panel into view', () => {
    const common = read('src/components/pages/CommonContextPanel.tsx')
    expect(common).toContain('pair?: { from: string; to: string; at: number } | null')
    expect(common).toContain('void findPair(pair.from, pair.to)')
    expect(common).toContain('[data-testid="common-context"]')
  })
})
