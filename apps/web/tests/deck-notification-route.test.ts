/**
 * COL-455 deck notification override: the markup the deck settings panel produces.
 *
 * Rendered with `renderToStaticMarkup`, so this covers the server output only: the three choices, the
 * label the group carries, and the direction the block declares in each language. The read and write
 * paths are covered at the route level in `notification-routes-api.test.ts`; the interactive states of
 * this component are not exercised here.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const get = vi.fn(async () => ({ ok: true, routes: [] }))
const setLocale = (value: string) => {
  ;(globalThis as unknown as { __lhLocale?: string }).__lhLocale = value
}

vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => get(...(args as [])),
  apiSend: async () => ({ ok: true }),
}))
vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: () => (globalThis as unknown as { __lhLocale?: string }).__lhLocale ?? 'en',
}))

import { createTranslator } from '@learning-hub/core'
import { DeckNotificationRoute } from '../../src/components/decks/DeckNotificationRoute'

const markup = () => renderToStaticMarkup(React.createElement(DeckNotificationRoute, { deckId: 7 }))

beforeEach(() => {
  setLocale('en')
  get.mockClear()
})

describe('DeckNotificationRoute markup', () => {
  it('offers exactly three answers, labelled from the catalog', () => {
    const html = markup()
    const t = createTranslator('en').t as (key: string) => string

    for (const key of ['default', 'in-app', 'off']) {
      expect(html).toContain(t(`collab.notify.deck.${key}`))
    }
    expect(html).toContain(t('collab.notify.deck.title'))
    expect(html).toContain(t('collab.notify.deck.hint'))
    expect((html.match(/<button/g) ?? []).length).toBe(3)
    expect(html).toContain('role="group"')
    // Nothing is claimed to be saved or failed before the first request resolves.
    expect(html).not.toContain('role="status"')
    expect(html).not.toContain('role="alert"')
    // The buttons are inert until the stored answer is known.
    expect((html.match(/disabled/g) ?? []).length).toBe(3)
  })

  it('states no choice as pressed before the stored answer is known', () => {
    expect(markup()).toContain('aria-pressed="false"')
    expect(markup()).not.toContain('aria-pressed="true"')
  })

  it('reads right to left in Arabic and left to right in English', () => {
    expect(markup()).toContain('dir="ltr"')

    setLocale('ar')
    const html = markup()
    const ar = createTranslator('ar').t as (key: string) => string

    expect(html).toContain('dir="rtl"')
    expect(html).toContain(ar('collab.notify.deck.off'))
    expect(html).not.toContain('collab.notify.deck.off')
  })

  it('does not name the person, only the deck', () => {
    const html = markup()
    expect(html).not.toMatch(/ownerId|actorId|principal/i)
  })
})
