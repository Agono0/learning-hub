import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { WeeklyPatternEditor } from '../src/components/decks/WeeklyPatternEditor'

/** Server render of the weekly pattern editor (spec 10.84): the first paint is the loading state. */
describe('WeeklyPatternEditor', () => {
  it('shows the loading state before the pattern arrives', () => {
    const html = renderToStaticMarkup(React.createElement(WeeklyPatternEditor, { deckId: 1 }))
    expect(html).toContain('Loading your week')
    expect(html).toContain('aria-live="polite"')
    expect(html).not.toContain('<select')
  })
})
