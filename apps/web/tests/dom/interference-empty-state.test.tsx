/**
 * RPR-103, first page-state box: an audit with no lookalike pairs renders the EmptyState, not an
 * empty list. This is the test that proves the DOM project works: it renders the real page, stubs
 * the transport with a real Response, and waits for the loaded state.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import InterferencePage from '../../app/interference/page'

const emptyAudit = {
  audit: {
    pairs: [],
    scanned: 0,
    dismissed: 0,
    confirmed: 0,
    truncated: false,
    skippedWords: 0,
    skippedGroups: 0,
    unlinkedCards: 0,
    cardsAffected: 0,
    byKind: {},
  },
  report: {
    headline: '0 lookalike pair(s) across 0 cards.',
    advice: [],
    caveats: [],
  },
  drills: [],
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Interference page with no lookalike pairs', () => {
  it('renders the EmptyState instead of an empty list', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify(emptyAudit), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    )

    render(React.createElement(InterferencePage))

    expect(await screen.findByText('No lookalike pairs')).toBeDefined()
    expect(screen.queryByText(/Drill this pair/)).toBeNull()
  })
})
