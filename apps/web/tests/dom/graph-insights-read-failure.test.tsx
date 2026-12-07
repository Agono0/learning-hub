/**
 * Insight cards that failed to read are not a graph with no insights (#2854).
 *
 * The panel caught the rejection, left `cards` empty and `pageCount` at 0, then drew both the
 * failure line and the view: with no pages counted the view took its "cards start at {min} pages"
 * branch, so a failed read told the reader their graph was too small. The guard draws the failure
 * with a retry and leaves both the empty sentence and the minimum-pages line for a read that
 * answered.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

import { en as insightsEn } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-collab'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'
import { GraphInsightsPanel } from '@/components/pages/GraphInsightsPanel'

let fail = false

beforeEach(() => {
  fail = false
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      if (fail) {
        return new Response(JSON.stringify({ error: 'boom' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        })
      }
      const path = String(input)
      const body = path.includes('/graph/insights') ? { cards: [], pages: 12 } : {}
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('GraphInsightsPanel', () => {
  it('says the read failed instead of claiming the graph has no insights', async () => {
    fail = true
    render(<GraphInsightsPanel workspaceId="w1" />)
    await screen.findByTestId('localized-load-failure')
    expect(screen.getByRole('button', { name: s4En['s4.failure.retry'] })).toBeTruthy()
    expect(screen.queryByText(/No insight cards for this graph/)).toBeNull()
    expect(
      screen.queryByText(new RegExp(insightsEn['graph.insights.min-pages'].split('{min}')[0]!)),
    ).toBeNull()
  })

  it('keeps the empty sentence for a read that answered with nothing', async () => {
    const { container } = render(<GraphInsightsPanel workspaceId="w1" />)
    await waitFor(() =>
      expect(container.querySelector('[data-testid="graph-insights-panel"]')).toBeTruthy(),
    )
    expect(container.querySelector('[data-testid="localized-load-failure"]')).toBeNull()
    expect(screen.getByText(/No insight cards for this graph/)).toBeTruthy()
  })
})
