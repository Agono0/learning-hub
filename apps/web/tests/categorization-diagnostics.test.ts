/**
 * Categorization studio diagnostics (CAT-209, CAT-510, CAT-605, CAT-707,
 * CAT-809): the module tree is reachable from the handler and the studio now
 * shows the map and the three comparisons.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { CANONICAL_CATEGORIZATION_SETS } from '@learning-hub/core/prototype-exemplar/content'
import { buildCategorizationMap } from '@learning-hub/core/categorization/studio-diagnostics'
import {
  CategorizationDiagnosticsPanel,
  CategoryMapChart,
  PrototypeExemplarStudio,
} from '../src/components/PrototypeExemplarStudio'
import { buildCategorizationDiagnostics } from '@learning-hub/core/categorization/studio-diagnostics'
import { POST } from '../src/server/handlers/prototype-exemplar/route'
import { OwnerRequest as Request } from './helpers/principal'

const set = CANONICAL_CATEGORIZATION_SETS[0]!

function perfectSubmission() {
  return {
    setId: set.id,
    typicalityRatings: { [set.testItems[0]!.id]: 2 },
    classifications: Object.fromEntries(set.testItems.map((item) => [item.id, item.category])),
  }
}

async function post(body: unknown): Promise<Response> {
  return POST(
    new Request('http://localhost/api/prototype-exemplar', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
}

describe('POST /api/prototype-exemplar diagnostics', () => {
  it('returns the three comparisons with the evaluation', async () => {
    const res = await post({ action: 'evaluate', submission: perfectSubmission() })
    expect(res.status).toBe(200)
    const data = await res.json()

    expect(data.evaluation).toBeDefined()
    expect(data.diagnostics.fuzziness).toHaveLength(set.testItems.length)
    expect(data.diagnostics.modelEvidence).not.toBeNull()
    expect(data.diagnostics.dualSystem).not.toBeNull()
    expect(data.diagnostics.dualSystem.totalTrials).toBe(set.testItems.length)
  })

  it('returns null comparisons for an empty submission instead of inventing one', async () => {
    const res = await post({ action: 'evaluate', submission: { setId: set.id } })
    const data = await res.json()
    expect(data.diagnostics.modelEvidence).toBeNull()
    expect(data.diagnostics.dualSystem).toBeNull()
    expect(data.diagnostics.fuzziness.length).toBe(set.testItems.length)
  })

  it('serves the map action with one point per test item', async () => {
    const res = await post({ action: 'map', submission: perfectSubmission() })
    expect(res.status).toBe(200)
    const data = await res.json()

    expect(data.map.source).toBe('feature-vectors')
    expect(data.map.points).toHaveLength(set.testItems.length)
    expect(data.map.points.every((p: { correct: boolean | null }) => p.correct === true)).toBe(true)
  })

  it('serves the enhanced six-card deck when asked', async () => {
    const res = await post({ action: 'deck', setId: set.id, criBaseline: 55, enhanced: true })
    expect(res.status).toBe(200)
    const data = await res.json()

    expect(data.deck.cards).toHaveLength(4)
    expect(data.enhancedDeck.cards).toHaveLength(6)
  })

  it('keeps the four-card deck as the default', async () => {
    const res = await post({ action: 'deck', setId: set.id, criBaseline: 55 })
    const data = await res.json()
    expect(data.deck.cards).toHaveLength(4)
    expect(data.enhancedDeck).toBeUndefined()
  })
})

describe('studio renders the map and the diagnostics panels', () => {
  it('renders the studio in server context with the insight tab available', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const html = renderToString(
      React.createElement(
        QueryClientProvider,
        { client: queryClient },
        React.createElement(PrototypeExemplarStudio),
      ),
    )
    expect(html).toContain('Insight &amp; Deck')
    expect(html).toContain('Exemplar Study')
  })

  it('renders the diagnostics panel from a real diagnostics object', () => {
    const diagnostics = buildCategorizationDiagnostics(set, perfectSubmission())
    const html = renderToString(
      React.createElement(CategorizationDiagnosticsPanel, { diagnostics }),
    )

    expect(html).toContain('Model diagnostics')
    expect(html).toContain('Predicted typicality from category probabilities')
    expect(html).toContain('Prototype vs exemplar (AIC)')
    expect(html).toContain('Verbal vs procedural system')
    // React splits adjacent text nodes with comment markers, so the model name
    // is asserted on its own.
    expect(html).toContain('Favours')
    expect(html).toContain(String(diagnostics.modelEvidence?.preferredModel))
  })

  it('renders an accessible svg map with a point per item', () => {
    const map = buildCategorizationMap(set, perfectSubmission())
    const html = renderToString(React.createElement(CategoryMapChart, { map }))

    expect(html).toContain('<svg')
    expect(html).toContain(`aria-label="Category map for ${set.id}`)
    expect(html.match(/<circle/g)?.length).toBe(map.points.length)
    expect(html).toContain('variance explained')
  })
})
