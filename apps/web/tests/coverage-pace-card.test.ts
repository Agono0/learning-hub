import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { CoveragePaceCard } from '../src/components/CoveragePaceCard'

/** Server render of the pace card: it starts in the loading state (the day is read in an effect, never at render). */
describe('CoveragePaceCard', () => {
  it('renders the title, the capacity field and a loading skeleton', () => {
    const client = new QueryClient()
    const html = renderToStaticMarkup(
      React.createElement(
        QueryClientProvider,
        { client },
        React.createElement(CoveragePaceCard, { courseId: 3 }),
      ),
    )
    expect(html).toContain('Pace to your exam')
    expect(html).toContain('Minutes you can study per day')
    expect(html).not.toContain('Exam in')
  })
})
