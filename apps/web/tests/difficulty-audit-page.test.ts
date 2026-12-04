/**
 * /difficulty page wiring (RPR-109): the data gate states and the always-on
 * evidence table. Same primed-QueryClient SSR pattern as pretest-page.test.ts.
 * The studio internals are covered by desirable-difficulty-studio-integration
 * and cognitive-difficulty-audit-api.test.ts; this file covers the page shell.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import DifficultyPage from '../app/difficulty/page'
import { en as s4lEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-leftovers'

const KEY = ['cognitive-difficulty-audit']

function freshClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } })
}

function render(qc: QueryClient): string {
  return renderToString(
    React.createElement(QueryClientProvider, { client: qc }, React.createElement(DifficultyPage)),
  )
}

const measuredPayload = {
  ok: true,
  measured: {
    retrievalMinutes: 42,
    sessionCount: 3,
    retrievalMinutesByDay: [10, 12, 20],
    consecutiveSameDeckReviews: 4,
    totalReviews: 57,
    distinctDecks: 2,
  },
  spacing: { verdict: 'spaced', guidance: 'Keep going.', totalMinutes: 42 },
  interleaving: { verdict: 'mixed', guidance: 'Mix decks.', totalReviews: 57 },
  techniqueMix: {
    measurable: false,
    note: 'Self-report only.',
    prompts: [{ techniqueId: 'rereading', question: 'Rereading minutes?', helper: 'Estimate.' }],
  },
  windowDays: 7,
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Difficulty audit page — data gate states', () => {
  it('loading: skeleton inside the reading panel, evidence table still present', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    )
    const html = render(freshClient())
    expect(html).toContain(s4lEn['s4l.difficulty.title'])
    expect(html).toContain('animate-pulse')
    expect(html).toContain(s4lEn['s4l.difficulty.evidenceTitle'])
    expect(html).not.toContain('difficulty-audit-studio')
  })

  it('error: the danger callout names the telemetry failure', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    )
    const qc = freshClient()
    qc.setQueryData(KEY, measuredPayload)
    const query = qc.getQueryCache().build(qc, { queryKey: KEY })
    query.setState({ status: 'error', error: new Error('boom'), fetchStatus: 'idle' })
    const html = render(qc)
    expect(html).toContain('data-testid="localized-load-failure"')
    expect(html).toContain('role="alert"')
    expect(html).not.toContain('difficulty-audit-studio')
  })

  it('an answer with no measured block is a failure, not a crash', () => {
    const qc = freshClient()
    qc.setQueryData(KEY, {})
    const html = render(qc)
    expect(html).toContain('data-testid="localized-load-failure"')
    expect(html).not.toContain('difficulty-audit-studio')
  })

  it('success: the studio mounts with the measured payload', () => {
    const qc = freshClient()
    qc.setQueryData(KEY, measuredPayload)
    const html = render(qc)
    expect(html).toContain('data-testid="difficulty-audit-studio"')
    expect(html).toContain('How did you actually study this week?')
    expect(html).toContain(s4lEn['s4l.difficulty.evidenceTitle'])
  })
})
