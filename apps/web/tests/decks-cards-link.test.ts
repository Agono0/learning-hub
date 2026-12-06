/**
 * The card browser (/cards) is reached from the decks page header, not from the nav.
 * Renders the real decks page with the deck list loaded and asserts the link is in the markup.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/decks',
  useSearchParams: () => new URLSearchParams(),
}))

import DecksPage from '../app/decks/page'

describe('decks page', () => {
  it('links the card browser once the decks have loaded', () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    client.setQueryData(['decks'], { decks: [] })
    const html = renderToString(
      React.createElement(QueryClientProvider, { client }, React.createElement(DecksPage)),
    )
    expect(html).toContain('href="/cards"')
    expect(html).toContain(createTranslator('en').t('cards.browser.title'))
  })
})
