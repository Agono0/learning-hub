/** Server render and helpers for the shared decks panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  SharedDeckRow,
  SharedDecksPanel,
  deckErrorKey,
  type SharedDeckView,
} from '../src/components/SharedDecksPanel'
const en = createTranslator('en').t

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const deck: SharedDeckView = {
  id: 's',
  title: 'Spanish',
  owner: 'ann',
  version: 2,
  cardCount: 12,
  mine: false,
  studied: false,
  membersStudied: 3,
  totalReviews: 40,
}
const noop = () => {}

describe('deckErrorKey', () => {
  it('maps the cap and a blocked card, and falls back plainly', () => {
    expect(deckErrorKey('cap')).toBe('l9.decks.err.cap')
    expect(deckErrorKey('blocked_card')).toBe('l9.decks.err.blocked')
    expect(deckErrorKey(undefined)).toBe('l9.decks.err.generic')
  })
})

describe('SharedDeckRow', () => {
  it('shows totals as a count and never a per member figure', () => {
    const out = html(
      React.createElement(SharedDeckRow, {
        deck,
        canRemove: false,
        t,
        onStudy: noop,
        onUpdate: noop,
        onRemove: noop,
      }),
    )
    expect(out).toContain('3 studied it, 40 reviews')
    expect(out).toContain('12 cards, version 2')
    expect(out).toContain('Study')
    expect(out).not.toContain('Push update')
    expect(out).not.toContain('Remove')
  })
  it('gives the owner update and remove', () => {
    const out = html(
      React.createElement(SharedDeckRow, {
        deck: { ...deck, mine: true },
        canRemove: true,
        t,
        onStudy: noop,
        onUpdate: noop,
        onRemove: noop,
      }),
    )
    expect(out).toContain('Push update')
    expect(out).toContain('Remove')
  })
})

describe('SharedDecksPanel', () => {
  it('renders the plain intro and a loading state, and nothing without a guild', () => {
    const out = html(
      React.createElement(SharedDecksPanel, { guildId: 1, alias: 'a', canModerate: false }),
    )
    expect(out).toContain(en('l9.decks.intro'))
    expect(out).toContain('Loading shared decks')
    expect(
      html(
        React.createElement(SharedDecksPanel, { guildId: null, alias: 'a', canModerate: false }),
      ),
    ).toBe('')
  })
  it('mirrors in Arabic', () => {
    const out = renderToString(
      React.createElement(SharedDecksPanel, {
        guildId: 1,
        alias: 'a',
        canModerate: false,
        locale: 'ar',
      }),
    )
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('المجموعات المشتركة')
  })
})
