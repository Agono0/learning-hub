/**
 * /debate page wiring (DBA-101): the Socratic Studio is the default view and
 * is not gated on the classic-mode list fetch; the Classic Courtroom bridge
 * is offered in the header. SSR renderToString with a pending list query,
 * the same pattern as pretest-page.test.ts. The studio internals are covered
 * by socratic-dialectic-studio-integration.test.ts; the classic branch needs
 * a client interaction (the view-mode toggle) and is out of SSR reach here.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import DebateArenaPage from '../app/debate/page'

function render(): string {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return renderToString(
    React.createElement(QueryClientProvider, { client: qc }, React.createElement(DebateArenaPage)),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Debate page — default studio view', () => {
  it('renders the studio with its default case while the list query is pending', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    )
    const html = render()
    expect(html).toContain('Debate Arena &amp; Protégé')
    expect(html).toContain('The Orthogonality Thesis')
  })

  it('offers the Classic Courtroom bridge in the header', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    )
    const html = render()
    expect(html).toContain('Classic Courtroom')
    expect(html).not.toContain('Could not load the arena')
  })
})
