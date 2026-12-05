import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DeckOptionsSheet } from '../src/components/DeckOptionsSheet'

/** Server render of the deck options sheet (spec 10): fields, defaults and the closed state. */
const noop = () => {}

describe('DeckOptionsSheet', () => {
  it('renders nothing while closed', () => {
    const html = renderToStaticMarkup(
      React.createElement(DeckOptionsSheet, {
        open: false,
        deckId: 1,
        options: null,
        onClose: noop,
        onSaved: noop,
      }),
    )
    expect(html).toBe('')
  })

  it('shows every option with its label and seven weekday chips', () => {
    const html = renderToStaticMarkup(
      React.createElement(DeckOptionsSheet, {
        open: true,
        deckId: 1,
        deckName: 'Biology',
        options: { maxReviewsPerDay: 50, easyWeekdays: 1 },
        onClose: noop,
        onSaved: noop,
      }),
    )
    for (const text of [
      'Deck options: Biology',
      'Daily review limit',
      'Longest gap between reviews',
      'New card order',
      'Hold back sibling cards',
      'Easy days',
      'Save options',
    ]) {
      expect(html).toContain(text)
    }
    expect((html.match(/aria-pressed/g) ?? []).length).toBe(7)
    expect(html).not.toMatch(/\bred-\d/)
  })
})
