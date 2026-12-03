import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n/index'
import { SharedSavedSearches } from '../src/components/search/SharedSavedSearches'

const t = (k: string) => CATALOGS.en[k] ?? k
describe('SharedSavedSearches', () => {
  it('says there are none', () => {
    expect(
      renderToStaticMarkup(React.createElement(SharedSavedSearches, { searches: [], t })),
    ).toContain('No saved searches yet.')
  })
  it('shows name, scope as a word, open link, dir=auto', () => {
    const html = renderToStaticMarkup(
      React.createElement(SharedSavedSearches, {
        searches: [
          {
            name: 'خطط',
            query: 'q',
            scope: 'shared',
            scopeLabelKey: 'collab.search.saved.scope.shared',
            link: '/search?q=q&scope=shared',
          },
        ],
        t,
        onDelete: () => {},
      }),
    )
    expect(html).toContain('Shared with me')
    expect(html).toContain('href="/search?q=q&amp;scope=shared"')
    expect(html).toContain('dir="auto"')
    expect(html).toContain('Delete')
  })
})
