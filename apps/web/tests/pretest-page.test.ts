/**
 * /pretest page wiring (RPR-105): the four render states of the data gate.
 * SSR renderToString over the real page with a primed QueryClient, the same
 * pattern as sp-projects-page-integration.test.ts. The lab itself is covered
 * by cognitive-pretesting-api.test.ts; this file covers only the page shell.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PretestPage from '../app/pretest/page'
import type { PretestCandidate } from '../src/components/PretestingLab'

const KEY = ['cognitive-pretesting']

function freshClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } })
}

function render(qc: QueryClient): string {
  return renderToString(
    React.createElement(QueryClientProvider, { client: qc }, React.createElement(PretestPage)),
  )
}

const candidate: PretestCandidate = {
  cardId: 7,
  front: 'Mitochondria',
  target: 'ATP production',
  kind: 'basic',
  question: 'What is the role of mitochondria?',
  relatedness: 0.8,
  solidPretest: false,
  stability: 1.2,
  difficulty: 4.5,
}

const protocol = { name: 'Pretesting', citation: 'Kornell et al. 2009', note: 'Guess first.' }

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Pretest page — data gate states', () => {
  it('loading: header plus skeleton while the query is pending', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    )
    const html = render(freshClient())
    expect(html).toContain('Pretest Lab')
    expect(html).toContain('animate-pulse')
    expect(html).not.toContain('pretesting-lab')
  })

  it('error: the danger callout names the failure', () => {
    // A mounted query with data keeps its status when a background refetch is
    // dispatched, so seed data first, then flip the state to error.
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    )
    const qc = freshClient()
    qc.setQueryData(KEY, { ok: true, candidates: [candidate], sampleSize: 1, protocol })
    const query = qc.getQueryCache().build(qc, { queryKey: KEY })
    query.setState({ status: 'error', error: new Error('boom'), fetchStatus: 'idle' })
    const html = render(qc)
    expect(html).toContain('Could not load pretest candidates')
    expect(html).not.toContain('animate-pulse')
  })

  it('empty: sampleSize 0 shows the honest empty state', () => {
    const qc = freshClient()
    qc.setQueryData(KEY, { ok: true, candidates: [], sampleSize: 0, protocol })
    const html = render(qc)
    expect(html).toContain('No young cards to pretest yet')
    expect(html).not.toContain('pretesting-lab')
  })

  it('success: candidates mount the lab and the protocol footer', () => {
    const qc = freshClient()
    qc.setQueryData(KEY, { ok: true, candidates: [candidate], sampleSize: 1, protocol })
    const html = render(qc)
    expect(html).toContain('data-testid="pretesting-lab"')
    expect(html).toContain('The pretesting protocol')
    expect(html).toContain('Kornell et al. 2009')
    expect(html).toContain('Guess first.')
  })
})
