import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SavedSearchesPanel } from '../src/components/SavedSearchesPanel'

/** Server render: the stored lists are read in an effect, so the first render is empty and matches the client. */
describe('SavedSearchesPanel', () => {
  it('renders nothing on the server (no storage read at render time)', () => {
    const html = renderToStaticMarkup(
      React.createElement(SavedSearchesPanel, { query: 'neural', onApply: () => {} }),
    )
    expect(html).toBe('')
  })
})
