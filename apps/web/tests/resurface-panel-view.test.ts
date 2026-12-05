/**
 * Today's resurfacing card (spec 18.03, ANN-007).
 *
 * The card has to say three things and nothing more: which quote, how long ago it was reviewed, and the
 * two decisions. The cases below render it with rows the rules module planned, so the cap and the age
 * wording are checked where a reader sees them, not only in core.
 */
import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ResurfaceCards } from '../src/components/reading/ResurfacePanel'

const items = [
  { id: 1, text: 'Attention is a budget.', sourceTitle: 'Deep Work', ageLabel: 'not reviewed yet' },
  { id: 2, text: 'Notes are a conversation.', sourceTitle: null, ageLabel: 'reviewed 30 days ago' },
]

const html = (over: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(ResurfaceCards, {
      items,
      discard: [],
      onSeen: () => {},
      onDiscard: () => {},
      ...over,
    }),
  )

describe('ResurfaceCards', () => {
  it('shows each quote with its source and how long ago it was reviewed', () => {
    const out = html()
    expect(out).toContain('Attention is a budget.')
    expect(out).toContain('Deep Work · not reviewed yet')
    expect(out).toContain('Notes are a conversation.')
    expect(out).toContain('reviewed 30 days ago')
  })

  it('offers both decisions on every quote', () => {
    const out = html()
    expect(out.match(/Still worth it/g)).toHaveLength(2)
    expect(out.match(/Let it go/g)).toHaveLength(2)
  })

  it('says so when there is nothing to revisit', () => {
    const out = html({ items: [] })
    expect(out).toContain('Nothing to revisit today')
    expect(out).not.toContain('Still worth it')
  })

  it('shows the discard suggestions with their reason', () => {
    const out = html({
      discard: [
        { ...items[1]!, suggestion: 'Shown 3 times without a decision. Keep it or let it go?' },
      ],
    })
    expect(out).toContain('Letting these go would be honest')
    expect(out).toContain('Shown 3 times without a decision. Keep it or let it go?')
  })

  it('explains quiet hours instead of looking empty', () => {
    const out = html({ items: [], quietUntil: '08:00' })
    expect(out).toContain('Quiet hours until 08:00')
    expect(out).not.toContain('Nothing to revisit today')
  })

  it('says the day is already full of reviews instead of adding to it', () => {
    const out = html({ items: [], deferredForLoad: 63 })
    expect(out).toContain('63 reviews due')
    expect(out).not.toContain('Nothing to revisit today')
  })
})
