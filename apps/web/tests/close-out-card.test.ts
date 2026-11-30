import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { CloseOutCard } from '../src/components/planner/CloseOutCard'

/** The card reads its snapshots in effects, so the server render is empty and cannot mismatch the client. */
describe('CloseOutCard', () => {
  it('renders nothing on the server', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        React.createElement(CloseOutCard, { plannedMinutes: 40 }),
      ),
    )
    expect(html).toBe('')
  })
})
