import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { CatchUpCard } from '../src/components/planner/CatchUpCard'

/** The ledger query only runs after mount, so the server render is empty and cannot mismatch the client. */
describe('CatchUpCard', () => {
  it('renders nothing on the server', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        React.createElement(CatchUpCard, {
          blocks: [{ day: 1, minutes: 30 }],
          weeklyMinutes: 180,
          restDay: 5,
        }),
      ),
    )
    expect(html).toBe('')
  })
})
