/**
 * @file apps/web/tests/flashcard-flip-button.test.ts
 * @description The flashcard's real flip control and its card language (spec 16.75 FSR-001).
 *
 * The card was a region with a Space hint and a click handler: a screen reader user met a region,
 * not a button, and the card text carried no language, so Arabic content was read with the page
 * voice. These tests pin the button, its two names, its expanded state and the language attributes.
 */

import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { cardLangAttributes, flipButtonLabel } from '../src/lib/flashcard-a11y'
import { AccessibleFlashcard } from '../src/ui/AccessibleFlashcard'

function render(props: Record<string, unknown> = {}) {
  return renderToStaticMarkup(
    React.createElement(AccessibleFlashcard, {
      id: 'card-1',
      front: 'What is cognitive load?',
      frontText: 'What is cognitive load?',
      back: 'The working memory cost of a task.',
      backText: 'The working memory cost of a task.',
      currentIndex: 0,
      totalCount: 4,
      ...props,
    }),
  )
}

describe('the flip control names what it will do', () => {
  it('says "Show answer" on the question face and "Show question" on the answer face', () => {
    expect(flipButtonLabel(false)).toBe('Show answer')
    expect(flipButtonLabel(true)).toBe('Show question')
  })

  it('renders as a real button with its expanded state', () => {
    const html = render()
    expect(html).toContain('<button')
    expect(html).toContain('Show answer')
    expect(html).toContain('aria-expanded="false"')
  })

  it('switches its name and expanded state when the card starts flipped', () => {
    const html = render({ defaultFlipped: true })
    expect(html).toContain('Show question')
    expect(html).toContain('aria-expanded="true"')
  })
})

describe('a card carries its own language', () => {
  it('adds nothing when the card has no language', () => {
    expect(cardLangAttributes(undefined)).toEqual({})
    expect(cardLangAttributes('  ')).toEqual({})
  })

  it('marks Arabic right to left and English left to right', () => {
    expect(cardLangAttributes('ar')).toEqual({ lang: 'ar', dir: 'rtl' })
    expect(cardLangAttributes('ar-EG')).toEqual({ lang: 'ar-eg', dir: 'rtl' })
    expect(cardLangAttributes('en')).toEqual({ lang: 'en', dir: 'ltr' })
  })

  it('puts the language on both faces, not only on the visible one', () => {
    const html = render({ lang: 'ar' })
    expect(html.match(/lang="ar"/g)?.length).toBe(2)
    expect(html.match(/dir="rtl"/g)?.length).toBe(2)
  })

  it('keeps the region label and the hidden answer face as they were', () => {
    const html = render()
    expect(html).toContain('role="region"')
    expect(html).toContain('aria-roledescription="flashcard"')
    expect(html).toContain('aria-label="Card 1 of 4: Question side"')
    expect(html).toContain('aria-hidden="true"')
  })
})
